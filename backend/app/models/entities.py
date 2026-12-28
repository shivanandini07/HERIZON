import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..database.session import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


class Project(Base):
    """Top-level requirements engineering project."""

    __tablename__ = "projects"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    title: Mapped[str] = mapped_column(String(200), default="Untitled Project")
    domain: Mapped[str] = mapped_column(String(100), default="Web Development")
    status: Mapped[str] = mapped_column(String(32), default="draft")
    owner_hash: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)
    created_at: Mapped[str] = mapped_column(String(40), default=_now)
    updated_at: Mapped[str] = mapped_column(String(40), default=_now, onupdate=_now)

    inputs: Mapped[list["ProjectInput"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="ProjectInput.created_at"
    )
    analyses: Mapped[list["AnalysisRecord"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="AnalysisRecord.created_at"
    )
    requirements: Mapped[list["RequirementItem"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="RequirementItem.req_code"
    )
    questions: Mapped[list["ClarificationQuestion"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="ClarificationQuestion.q_code"
    )
    brief_versions: Mapped[list["BriefVersion"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="BriefVersion.version_number"
    )
    history: Mapped[list["AuditLog"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="AuditLog.created_at.desc()"
    )
    conversations: Mapped[list["ConversationMessage"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="ConversationMessage.created_at"
    )
    review_links: Mapped[list["ReviewLink"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="ReviewLink.created_at.desc()"
    )
    client_feedbacks: Mapped[list["ClientFeedback"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="ClientFeedback.created_at.desc()"
    )
    feedback_suggestions: Mapped[list["FeedbackSuggestion"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="FeedbackSuggestion.created_at"
    )


class ProjectInput(Base):
    """Raw multimodal input (text, image, or audio) attached to a project."""

    __tablename__ = "project_inputs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    input_type: Mapped[str] = mapped_column(String(20))  # text | image | audio
    raw_text: Mapped[str] = mapped_column(Text, default="")
    file_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    mime_type: Mapped[str | None] = mapped_column(String(100), nullable=True)
    file_size: Mapped[int | None] = mapped_column(Integer, nullable=True)
    storage_path: Mapped[str | None] = mapped_column(String(500), nullable=True)
    extracted_text: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[str] = mapped_column(String(40), default=_now)

    project: Mapped["Project"] = relationship(back_populates="inputs")


class AnalysisRecord(Base):
    """Snapshot of an AI analysis run for a project."""

    __tablename__ = "analysis_records"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    source_text: Mapped[str] = mapped_column(Text)
    project_summary: Mapped[str] = mapped_column(Text, default="")
    detected_objectives: Mapped[list] = mapped_column(JSON, default=list)
    ambiguities: Mapped[list] = mapped_column(JSON, default=list)
    contradictions: Mapped[list] = mapped_column(JSON, default=list)
    assumptions: Mapped[list] = mapped_column(JSON, default=list)
    out_of_scope: Mapped[list] = mapped_column(JSON, default=list)
    stages_completed: Mapped[list] = mapped_column(JSON, default=list)
    created_at: Mapped[str] = mapped_column(String(40), default=_now)

    project: Mapped["Project"] = relationship(back_populates="analyses")


class RequirementItem(Base):
    """Individual extracted requirement classified as Confirmed, Unclear, or Missing."""

    __tablename__ = "requirement_items"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    analysis_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    req_code: Mapped[str] = mapped_column(String(20))
    classification: Mapped[str] = mapped_column(String(20))  # Confirmed | Unclear | Missing
    description: Mapped[str] = mapped_column(Text)
    evidence: Mapped[str | None] = mapped_column(Text, nullable=True)
    explanation: Mapped[str] = mapped_column(Text, default="")
    source_type: Mapped[str] = mapped_column(String(20), default="text")
    confidence: Mapped[float] = mapped_column(default=0.9)
    resolution_status: Mapped[str] = mapped_column(String(20), default="open")  # open | resolved | reopened
    notes: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[str] = mapped_column(String(40), default=_now)
    updated_at: Mapped[str] = mapped_column(String(40), default=_now, onupdate=_now)

    project: Mapped["Project"] = relationship(back_populates="requirements")


class ClarificationQuestion(Base):
    """Targeted client clarification question linked to an unresolved requirement or gap."""

    __tablename__ = "clarification_questions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    analysis_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    q_code: Mapped[str] = mapped_column(String(20))
    question_text: Mapped[str] = mapped_column(Text)
    reason: Mapped[str] = mapped_column(Text, default="")
    related_requirement_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    category: Mapped[str] = mapped_column(String(60), default="Features and functionality")
    priority: Mapped[str] = mapped_column(String(20), default="medium")  # high | medium | low
    answer_type: Mapped[str] = mapped_column(String(20), default="text")  # text | choice | boolean
    choices: Mapped[list] = mapped_column(JSON, default=list)
    status: Mapped[str] = mapped_column(String(20), default="unanswered")  # unanswered | answered | undecided | skipped
    answer_text: Mapped[str] = mapped_column(Text, default="")
    skip_reason: Mapped[str] = mapped_column(Text, default="")
    answered_at: Mapped[str | None] = mapped_column(String(40), nullable=True)

    project: Mapped["Project"] = relationship(back_populates="questions")


class BriefVersion(Base):
    """Versioned structured 22-section project brief."""

    __tablename__ = "brief_versions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    version_number: Mapped[int] = mapped_column(Integer, default=1)
    brief_data: Mapped[dict] = mapped_column(JSON, default=dict)
    markdown_content: Mapped[str] = mapped_column(Text, default="")
    change_summary: Mapped[str] = mapped_column(String(300), default="Initial brief generated")
    created_at: Mapped[str] = mapped_column(String(40), default=_now)

    project: Mapped["Project"] = relationship(back_populates="brief_versions")


class AuditLog(Base):
    """Change history and audit trail for a project."""

    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    action: Mapped[str] = mapped_column(String(100))
    actor: Mapped[str] = mapped_column(String(30), default="user")
    details: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[str] = mapped_column(String(40), default=_now)

    project: Mapped["Project"] = relationship(back_populates="history")


class ConversationMessage(Base):
    """Persistent AI assistant conversation message associated with a project."""

    __tablename__ = "conversation_messages"
    __table_args__ = (
        Index("ix_conv_project_created", "project_id", "created_at"),
        Index("ix_conv_id_created", "conversation_id", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    conversation_id: Mapped[str] = mapped_column(String(36), index=True)
    role: Mapped[str] = mapped_column(String(20))  # user | assistant
    content: Mapped[str] = mapped_column(Text)
    created_at: Mapped[str] = mapped_column(String(40), default=_now)

    project: Mapped["Project"] = relationship(back_populates="conversations")


class ReviewLink(Base):
    """Cryptographically secure shareable link for external client review."""

    __tablename__ = "review_links"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    expires_at: Mapped[str | None] = mapped_column(String(40), nullable=True)
    revoked_at: Mapped[str | None] = mapped_column(String(40), nullable=True)
    last_accessed_at: Mapped[str | None] = mapped_column(String(40), nullable=True)
    submission_count: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[str] = mapped_column(String(40), default=_now)

    project: Mapped["Project"] = relationship(back_populates="review_links")


class ClientFeedback(Base):
    """Client responses submitted through a public review link."""

    __tablename__ = "client_feedback"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    review_link_id: Mapped[str | None] = mapped_column(
        ForeignKey("review_links.id", ondelete="SET NULL"), nullable=True
    )
    client_name: Mapped[str] = mapped_column(String(120), default="")
    client_email: Mapped[str] = mapped_column(String(200), default="")
    requirement_responses: Mapped[list] = mapped_column(JSON, default=list)
    question_answers: Mapped[list] = mapped_column(JSON, default=list)
    additional_requirements: Mapped[str] = mapped_column(Text, default="")
    constraints_preferences: Mapped[str] = mapped_column(Text, default="")
    overall_comment: Mapped[str] = mapped_column(Text, default="")
    ai_analysis: Mapped[dict] = mapped_column(JSON, default=dict)
    status: Mapped[str] = mapped_column(String(24), default="submitted")
    created_at: Mapped[str] = mapped_column(String(40), default=_now)

    project: Mapped["Project"] = relationship(back_populates="client_feedbacks")
    suggestions: Mapped[list["FeedbackSuggestion"]] = relationship(
        back_populates="feedback", cascade="all, delete-orphan"
    )


class FeedbackSuggestion(Base):
    """AI-suggested requirement update derived from client feedback, pending developer approval."""

    __tablename__ = "feedback_suggestions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    feedback_id: Mapped[str] = mapped_column(ForeignKey("client_feedback.id", ondelete="CASCADE"), index=True)
    target_requirement_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    action_type: Mapped[str] = mapped_column(String(24), default="update")  # confirm | update | add | flag_conflict
    proposed_classification: Mapped[str] = mapped_column(String(20), default="Confirmed")
    original_description: Mapped[str] = mapped_column(Text, default="")
    proposed_description: Mapped[str] = mapped_column(Text)
    rationale: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(20), default="pending")  # pending | accepted | rejected
    reviewed_at: Mapped[str | None] = mapped_column(String(40), nullable=True)
    created_at: Mapped[str] = mapped_column(String(40), default=_now)

    project: Mapped["Project"] = relationship(back_populates="feedback_suggestions")
    feedback: Mapped["ClientFeedback"] = relationship(back_populates="suggestions")
