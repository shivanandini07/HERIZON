from datetime import datetime, timezone
from sqlalchemy.orm import Session

from ..agents.requirement_pipeline import (
    render_brief_markdown,
    run_requirement_analysis,
    verify_analysis_evidence,
)
from ..models.entities import (
    AnalysisRecord,
    AuditLog,
    BriefVersion,
    ClarificationQuestion,
    ClientFeedback,
    FeedbackSuggestion,
    Project,
    ProjectInput,
    RequirementItem,
    ReviewLink,
)
from ..schemas.analysis import AIAnalysisOutput, AIStructuredBrief


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def serialize_project_summary(p: Project) -> dict:
    reqs = p.requirements
    return {
        "id": p.id,
        "title": p.title,
        "domain": p.domain,
        "status": p.status,
        "completeness": compute_project_completeness(p),
        "created_at": p.created_at,
        "updated_at": p.updated_at,
        "confirmed_count": sum(1 for r in reqs if r.classification == "Confirmed"),
        "unclear_count": sum(1 for r in reqs if r.classification == "Unclear"),
        "missing_count": sum(1 for r in reqs if r.classification == "Missing"),
        "open_questions_count": sum(1 for q in p.questions if q.status == "unanswered"),
        "brief_version_count": len(p.brief_versions),
    }


def compute_project_completeness(p: Project) -> dict:
    """Calculate project requirement completeness consistently from confirmed, unclear, and missing items."""
    reqs = p.requirements or []
    total = len(reqs)
    if total == 0:
        return {
            "percentage": 0,
            "confirmed": 0,
            "unclear": 0,
            "missing": 0,
            "total": 0,
            "open_questions": 0,
            "answered_questions": 0,
            "missing_details": [],
            "unclear_details": [],
            "suggestions": ["Submit a project request to begin requirement extraction."],
        }

    questions = p.questions or []
    linked_answered_req_ids = {
        q.related_requirement_id
        for q in questions
        if q.status == "answered" and q.related_requirement_id
    }

    confirmed = 0
    unclear = 0
    missing = 0
    earned = 0.0
    missing_details: list[str] = []
    unclear_details: list[str] = []

    for r in reqs:
        if (
            r.classification == "Confirmed"
            or r.resolution_status == "resolved"
            or (r.id and r.id in linked_answered_req_ids)
        ):
            confirmed += 1
            earned += 1.0
        elif r.classification == "Unclear":
            unclear += 1
            earned += 0.45
            unclear_details.append(r.description)
        else:
            missing += 1
            missing_details.append(r.description)

    open_qs = sum(1 for q in questions if q.status == "unanswered")
    answered_qs = sum(1 for q in questions if q.status == "answered")
    base_ratio = earned / total
    unlinked_qs = [q for q in questions if not q.related_requirement_id]
    unlinked_answered = sum(1 for q in unlinked_qs if q.status == "answered")
    bonus_ratio = (
        (unlinked_answered / len(unlinked_qs)) * (1.0 - base_ratio) * 0.5
        if unlinked_qs and unlinked_answered > 0
        else 0.0
    )

    pct = max(0, min(100, round((base_ratio + bonus_ratio) * 100)))

    suggestions: list[str] = []
    if missing_details:
        suggestions.append(
            f"Define {len(missing_details)} missing decision(s): {', '.join(missing_details[:3])}"
            + ("..." if len(missing_details) > 3 else ".")
        )
    if unclear_details:
        suggestions.append(
            f"Clarify {len(unclear_details)} vague requirement(s) with measurable criteria: {', '.join(unclear_details[:2])}"
            + ("..." if len(unclear_details) > 2 else ".")
        )
    if open_qs > 0:
        suggestions.append(
            f"Answer {open_qs} open clarification question(s) and re-analyze to increase brief completeness."
        )
    if not suggestions:
        suggestions.append("All extracted requirements are confirmed and ready for development.")

    return {
        "percentage": pct,
        "confirmed": confirmed,
        "unclear": unclear,
        "missing": missing,
        "total": total,
        "open_questions": open_qs,
        "answered_questions": answered_qs,
        "missing_details": missing_details,
        "unclear_details": unclear_details,
        "suggestions": suggestions,
    }


def serialize_project_detail(p: Project) -> dict:
    latest_analysis = p.analyses[-1] if p.analyses else None
    latest_brief = p.brief_versions[-1] if p.brief_versions else None
    return {
        "id": p.id,
        "title": p.title,
        "domain": p.domain,
        "status": p.status,
        "completeness": compute_project_completeness(p),
        "created_at": p.created_at,
        "updated_at": p.updated_at,
        "inputs": [
            {
                "id": inp.id,
                "input_type": inp.input_type,
                "raw_text": inp.raw_text,
                "file_name": inp.file_name,
                "mime_type": inp.mime_type,
                "file_size": inp.file_size,
                "has_file": bool(inp.storage_path),
                "extracted_text": inp.extracted_text,
                "created_at": inp.created_at,
            }
            for inp in p.inputs
        ],
        "analysis": {
            "id": latest_analysis.id,
            "source_text": latest_analysis.source_text,
            "project_summary": latest_analysis.project_summary,
            "detected_objectives": latest_analysis.detected_objectives,
            "ambiguities": latest_analysis.ambiguities,
            "contradictions": latest_analysis.contradictions,
            "assumptions": latest_analysis.assumptions,
            "out_of_scope": latest_analysis.out_of_scope,
            "stages_completed": latest_analysis.stages_completed,
            "created_at": latest_analysis.created_at,
        }
        if latest_analysis
        else None,
        "requirements": [
            {
                "id": r.id,
                "req_code": r.req_code,
                "classification": r.classification,
                "description": r.description,
                "evidence": r.evidence,
                "explanation": r.explanation,
                "source_type": r.source_type,
                "confidence": r.confidence,
                "resolution_status": r.resolution_status,
                "notes": r.notes,
                "created_at": r.created_at,
                "updated_at": r.updated_at,
            }
            for r in p.requirements
        ],
        "clarification_questions": [
            {
                "id": q.id,
                "q_code": q.q_code,
                "question_text": q.question_text,
                "reason": q.reason,
                "related_requirement_id": q.related_requirement_id,
                "category": q.category,
                "priority": q.priority,
                "answer_type": q.answer_type,
                "choices": q.choices,
                "status": q.status,
                "answer_text": q.answer_text,
                "skip_reason": q.skip_reason,
                "answered_at": q.answered_at,
            }
            for q in p.questions
        ],
        "brief": {
            "id": latest_brief.id,
            "version_number": latest_brief.version_number,
            "brief_data": latest_brief.brief_data,
            "markdown_content": latest_brief.markdown_content,
            "change_summary": latest_brief.change_summary,
            "created_at": latest_brief.created_at,
        }
        if latest_brief
        else None,
        "brief_versions": [
            {
                "id": v.id,
                "version_number": v.version_number,
                "brief_data": v.brief_data,
                "markdown_content": v.markdown_content,
                "change_summary": v.change_summary,
                "created_at": v.created_at,
            }
            for v in p.brief_versions
        ],
        "history": [
            {
                "id": h.id,
                "action": h.action,
                "actor": h.actor,
                "details": h.details,
                "created_at": h.created_at,
            }
            for h in p.history
        ],
        "conversations": [
            {
                "id": m.id,
                "conversation_id": m.conversation_id,
                "role": m.role,
                "content": m.content,
                "created_at": m.created_at,
            }
            for m in p.conversations
        ],
        "review_links": [
            {
                "id": rl.id,
                "expires_at": rl.expires_at,
                "revoked_at": rl.revoked_at,
                "last_accessed_at": rl.last_accessed_at,
                "submission_count": rl.submission_count,
                "created_at": rl.created_at,
                "status": (
                    "revoked"
                    if rl.revoked_at
                    else (
                        "expired"
                        if rl.expires_at and rl.expires_at < _now()
                        else ("submitted" if rl.submission_count > 0 else "active")
                    )
                ),
            }
            for rl in (p.review_links or [])
        ],
        "client_feedbacks": [
            {
                "id": fb.id,
                "review_link_id": fb.review_link_id,
                "client_name": fb.client_name,
                "client_email": fb.client_email,
                "requirement_responses": fb.requirement_responses,
                "question_answers": fb.question_answers,
                "additional_requirements": fb.additional_requirements,
                "constraints_preferences": fb.constraints_preferences,
                "overall_comment": fb.overall_comment,
                "ai_analysis": fb.ai_analysis,
                "status": fb.status,
                "created_at": fb.created_at,
            }
            for fb in (p.client_feedbacks or [])
        ],
        "feedback_suggestions": [
            {
                "id": s.id,
                "feedback_id": s.feedback_id,
                "target_requirement_id": s.target_requirement_id,
                "action_type": s.action_type,
                "proposed_classification": s.proposed_classification,
                "original_description": s.original_description,
                "proposed_description": s.proposed_description,
                "rationale": s.rationale,
                "status": s.status,
                "reviewed_at": s.reviewed_at,
                "created_at": s.created_at,
            }
            for s in (p.feedback_suggestions or [])
        ],
    }


def create_brief_version_from_requirements(
    db: Session, project: Project, change_summary: str
) -> BriefVersion:
    """Sync the latest BriefVersion's requirement lists with current RequirementItems and persist a new version."""
    latest = project.brief_versions[-1] if project.brief_versions else None
    base_data = dict(latest.brief_data) if latest and isinstance(latest.brief_data, dict) else {}
    confirmed = [r.description for r in project.requirements if r.classification == "Confirmed"]
    unclear = [r.description for r in project.requirements if r.classification == "Unclear"]
    missing = [r.description for r in project.requirements if r.classification == "Missing"]
    open_qs = [q.question_text for q in project.questions if q.status == "unanswered"]

    merged = {
        "project_title": base_data.get("project_title") or project.title,
        "project_overview": base_data.get("project_overview") or (project.analyses[-1].project_summary if project.analyses else ""),
        "problem_statement": base_data.get("problem_statement") or "To be confirmed",
        "project_objectives": base_data.get("project_objectives") or [],
        "target_audience": base_data.get("target_audience") or "To be confirmed",
        "confirmed_requirements": confirmed,
        "unclear_requirements": unclear,
        "missing_information": missing,
        "functional_requirements": confirmed,
        "non_functional_requirements": base_data.get("non_functional_requirements") or [],
        "design_expectations": base_data.get("design_expectations") or "To be confirmed",
        "technical_expectations": base_data.get("technical_expectations") or "To be confirmed",
        "integrations": base_data.get("integrations") or "To be confirmed",
        "constraints": base_data.get("constraints") or "To be confirmed",
        "dependencies": base_data.get("dependencies") or "To be confirmed",
        "timeline": base_data.get("timeline") or "To be confirmed",
        "budget": base_data.get("budget") or "To be confirmed",
        "assumptions_requiring_approval": base_data.get("assumptions_requiring_approval") or [],
        "out_of_scope_items": base_data.get("out_of_scope_items") or [],
        "open_questions": open_qs,
        "acceptance_criteria": base_data.get("acceptance_criteria") or [],
        "project_readiness_summary": (
            "All requirements confirmed and ready for build."
            if not unclear and not missing
            else f"{len(confirmed)} confirmed, {len(unclear)} unclear, {len(missing)} missing."
        ),
    }
    brief_obj = AIStructuredBrief(**merged)
    next_version = (latest.version_number + 1) if latest else 1
    bv = BriefVersion(
        project_id=project.id,
        version_number=next_version,
        brief_data=brief_obj.model_dump(),
        markdown_content=render_brief_markdown(brief_obj),
        change_summary=change_summary[:300],
    )
    db.add(bv)
    project.updated_at = _now()
    return bv


def persist_analysis_output(
    db: Session,
    project: Project,
    source_text: str,
    output: AIAnalysisOutput,
    source_type: str = "text",
    change_summary: str = "Initial AI requirements analysis",
    preserve_answered_questions: bool = False,
) -> AnalysisRecord:
    """Persist AIAnalysisOutput into normalized tables for a project."""
    stages = [
        "Input received",
        "Input normalised",
        "Text extracted",
        "Requirements identified",
        "Evidence examined",
        "Requirements classified",
        "Ambiguities detected",
        "Contradictions checked",
        "Clarification questions generated",
        "Structured brief prepared",
    ]

    if output.project_title and project.title in ("Untitled Project", ""):
        project.title = output.project_title[:200]

    analysis = AnalysisRecord(
        project_id=project.id,
        source_text=source_text,
        project_summary=output.project_summary,
        detected_objectives=output.detected_objectives,
        ambiguities=[a.model_dump() for a in output.ambiguities],
        contradictions=[c.model_dump() for c in output.contradictions],
        assumptions=output.assumptions,
        out_of_scope=output.out_of_scope,
        stages_completed=stages,
    )
    db.add(analysis)
    db.flush()

    # Replace active requirements with fresh verified analysis
    for old_req in list(project.requirements):
        db.delete(old_req)
    db.flush()

    desc_to_req_id: dict[str, str] = {}
    for idx, req in enumerate(output.requirements, start=1):
        item = RequirementItem(
            project_id=project.id,
            analysis_id=analysis.id,
            req_code=f"REQ-{idx:03d}",
            classification=req.classification,
            description=req.description,
            evidence=req.evidence,
            explanation=req.explanation,
            source_type=req.source_type or source_type,
            confidence=req.confidence,
            resolution_status="resolved" if req.classification == "Confirmed" else "open",
        )
        db.add(item)
        db.flush()
        desc_to_req_id[req.description.lower()] = item.id

    # Preserve answered/skipped questions if refining, replace unanswered ones
    existing_answered = []
    if preserve_answered_questions:
        for old_q in list(project.questions):
            if old_q.status in ("answered", "undecided", "skipped"):
                existing_answered.append(old_q.question_text.strip().lower())
            else:
                db.delete(old_q)
    else:
        for old_q in list(project.questions):
            db.delete(old_q)
    db.flush()

    q_offset = len(existing_answered)
    for idx, q in enumerate(output.clarification_questions, start=1):
        if q.question_text.strip().lower() in existing_answered:
            continue
        rel_id = desc_to_req_id.get(q.related_requirement_desc.lower())
        cq = ClarificationQuestion(
            project_id=project.id,
            analysis_id=analysis.id,
            q_code=f"Q-{q_offset + idx:03d}",
            question_text=q.question_text,
            reason=q.reason,
            related_requirement_id=rel_id,
            category=q.category,
            priority=q.priority,
            answer_type=q.answer_type,
            choices=q.choices,
            status="unanswered",
        )
        db.add(cq)

    next_version = (project.brief_versions[-1].version_number + 1) if project.brief_versions else 1
    brief_md = render_brief_markdown(output.project_brief)
    bv = BriefVersion(
        project_id=project.id,
        version_number=next_version,
        brief_data=output.project_brief.model_dump(),
        markdown_content=brief_md,
        change_summary=change_summary,
    )
    db.add(bv)

    has_open = any(r.classification != "Confirmed" for r in output.requirements)
    project.status = "clarifying" if has_open else "ready"
    project.updated_at = _now()

    db.add(
        AuditLog(
            project_id=project.id,
            action="analysis_completed",
            actor="ai",
            details={
                "analysis_id": analysis.id,
                "brief_version": next_version,
                "confirmed": sum(1 for r in output.requirements if r.classification == "Confirmed"),
                "unclear": sum(1 for r in output.requirements if r.classification == "Unclear"),
                "missing": sum(1 for r in output.requirements if r.classification == "Missing"),
            },
        )
    )
    db.commit()
    db.refresh(project)
    return analysis
