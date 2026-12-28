from datetime import datetime, timedelta, timezone

from app.api.routes import projects as routes
from app.database.session import get_db
from app.main import app
from app.models.entities import ReviewLink
from app.schemas.analysis import (
    AIAnalysisOutput,
    AIFeedbackAnalysisOutput,
    AIFeedbackSuggestion,
    AIRequirement,
    AIClarificationQuestion,
    AIStructuredBrief,
)


def _seed_analysis():
    return AIAnalysisOutput(
        project_title="Client Portal Revamp",
        project_summary="Modernizing customer onboarding portal.",
        detected_objectives=["Streamline onboarding"],
        requirements=[
            AIRequirement(
                classification="Confirmed",
                description="Email and password login",
                evidence="email and password login",
                explanation="Explicitly stated.",
            ),
            AIRequirement(
                classification="Unclear",
                description="Fast dashboard loading",
                evidence="fast dashboard",
                explanation="Needs measurable target.",
            ),
        ],
        clarification_questions=[
            AIClarificationQuestion(
                question_text="What page load time target is required?",
                reason="Define measurable speed criteria.",
                related_requirement_desc="Fast dashboard loading",
                category="Technical requirements",
                priority="high",
            )
        ],
        project_brief=AIStructuredBrief(
            project_title="Client Portal Revamp",
            project_overview="Modernizing customer onboarding portal.",
            problem_statement="Onboarding is slow.",
            confirmed_requirements=["Email and password login"],
            unclear_requirements=["Fast dashboard loading"],
        ),
    )


def test_full_client_review_collaboration_workflow(client, monkeypatch):
    async def fake_analyze(*args, **kwargs):
        return _seed_analysis()

    async def fake_feedback_analyze(*args, **kwargs):
        return AIFeedbackAnalysisOutput(
            summary="Client clarified dashboard speed target and requested SSO.",
            newly_confirmed=["Dashboard load time under 2 seconds"],
            corrected_requirements=["Dashboard load time under 2 seconds"],
            remaining_ambiguities=[],
            contradictions=[],
            suggestions=[
                AIFeedbackSuggestion(
                    target_req_code="REQ-002",
                    action_type="update",
                    proposed_classification="Confirmed",
                    proposed_description="Dashboard must load in under 2 seconds",
                    rationale="Client specified a 2-second SLA.",
                ),
                AIFeedbackSuggestion(
                    target_req_code=None,
                    action_type="add",
                    proposed_classification="Confirmed",
                    proposed_description="Support Google SSO login",
                    rationale="Client requested SSO in additional requirements.",
                ),
            ],
        )

    monkeypatch.setattr(routes, "run_requirement_analysis", fake_analyze)
    monkeypatch.setattr(routes, "analyze_client_feedback", fake_feedback_analyze)
    monkeypatch.setattr(routes.settings, "openai_api_key", "test-key")

    dev_headers = {"X-Owner-Token": "d" * 64}
    other_headers = {"X-Owner-Token": "e" * 64}

    # 1. Developer analyzes project
    res = client.post(
        "/api/analyze",
        json={"title": "Client Portal Revamp", "domain": "Web Development", "text": "Need email and password login and fast dashboard."},
        headers=dev_headers,
    )
    assert res.status_code == 200
    proj = res.json()
    pid = proj["id"]
    req_1_id = proj["requirements"][0]["id"]
    req_2_id = proj["requirements"][1]["id"]
    q_1_id = proj["clarification_questions"][0]["id"]

    # Other owner cannot create review link on this project
    forbidden = client.post(f"/api/projects/{pid}/review-links", json={"expires_in_days": 7}, headers=other_headers)
    assert forbidden.status_code == 404

    # 2. Developer generates review link
    link_res = client.post(f"/api/projects/{pid}/review-links", json={"expires_in_days": 7}, headers=dev_headers)
    assert link_res.status_code == 200
    link_data = link_res.json()
    raw_token = link_data["token"]
    assert len(raw_token) >= 32

    # 3. Public client opens /api/review/{token} without auth headers
    pub_res = client.get(f"/api/review/{raw_token}")
    assert pub_res.status_code == 200
    pub_body = pub_res.json()
    assert pub_body["project_title"] == "Client Portal Revamp"
    assert "owner_hash" not in pub_body
    assert "history" not in pub_body
    assert len(pub_body["requirements"]) == 2

    # 4. Client submits feedback
    sub_res = client.post(
        f"/api/review/{raw_token}/submit",
        json={
            "client_name": "Alex",
            "requirement_responses": [
                {"requirement_id": req_1_id, "action": "confirmed"},
                {"requirement_id": req_2_id, "action": "corrected", "correction_text": "Under 2 seconds load time"},
            ],
            "question_answers": [{"question_id": q_1_id, "answer_text": "Under 2 seconds"}],
            "additional_requirements": "Also add Google SSO login",
            "overall_comment": "Looks great overall.",
        },
    )
    assert sub_res.status_code == 200
    assert sub_res.json()["ok"] is True

    # 5. Duplicate submission on same link is blocked
    dup_res = client.post(f"/api/review/{raw_token}/submit", json={"overall_comment": "duplicate"})
    assert dup_res.status_code == 409

    # 6. Developer inspects feedback & suggestions inside existing project
    dev_proj = client.get(f"/api/projects/{pid}", headers=dev_headers).json()
    assert len(dev_proj["client_feedbacks"]) == 1
    assert len(dev_proj["feedback_suggestions"]) == 2
    s_accept = dev_proj["feedback_suggestions"][0]
    s_reject = dev_proj["feedback_suggestions"][1]
    initial_brief_versions = len(dev_proj["brief_versions"])

    # 7. Developer accepts first suggestion -> updates requirement + creates new brief version
    acc_res = client.post(
        f"/api/projects/{pid}/feedback-suggestions/{s_accept['id']}/decision",
        json={"decision": "accepted"},
        headers=dev_headers,
    )
    assert acc_res.status_code == 200
    acc_proj = acc_res.json()
    updated_req2 = next(r for r in acc_proj["requirements"] if r["id"] == req_2_id)
    assert updated_req2["description"] == "Dashboard must load in under 2 seconds"
    assert updated_req2["classification"] == "Confirmed"
    assert len(acc_proj["brief_versions"]) == initial_brief_versions + 1

    # 8. Developer rejects second suggestion -> brief and requirement count unchanged
    rej_res = client.post(
        f"/api/projects/{pid}/feedback-suggestions/{s_reject['id']}/decision",
        json={"decision": "rejected"},
        headers=dev_headers,
    )
    assert rej_res.status_code == 200
    rej_proj = rej_res.json()
    assert len(rej_proj["requirements"]) == 2
    assert len(rej_proj["brief_versions"]) == initial_brief_versions + 1
    actions = [h["action"] for h in rej_proj["history"]]
    assert "suggestion_accepted" in actions
    assert "suggestion_rejected" in actions
    assert "client_feedback_submitted" in actions

    # 9. Revoking link disables public access
    rev_res = client.post(f"/api/projects/{pid}/review-links/{link_data['id']}/revoke", headers=dev_headers)
    assert rev_res.status_code == 200
    after_rev = client.get(f"/api/review/{raw_token}")
    assert after_rev.status_code == 410

    # 10. Expired link is also rejected
    link2_res = client.post(f"/api/projects/{pid}/review-links", json={"expires_in_days": 1}, headers=dev_headers)
    link2 = link2_res.json()
    db_gen = app.dependency_overrides[get_db]()
    db_sess = next(db_gen)
    try:
        db_link = db_sess.get(ReviewLink, link2["id"])
        db_link.expires_at = (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat()
        db_sess.commit()
    finally:
        db_gen.close()
    after_exp = client.get(f"/api/review/{link2['token']}")
    assert after_exp.status_code == 410
