/**
 * Independently calculate project requirement completeness from confirmed, unclear,
 * and missing requirements, plus open clarification questions.
 * Mirrors backend `compute_project_completeness` scoring logic.
 */
export function calculateCompleteness(requirements = [], questions = []) {
  const total = requirements.length
  if (total === 0) {
    return {
      percentage: 0,
      confirmed: 0,
      unclear: 0,
      missing: 0,
      total: 0,
      openQuestions: 0,
      answeredQuestions: 0,
      missingDetails: [],
      unclearDetails: [],
      suggestions: ['Submit a project request to begin requirement extraction.'],
    }
  }

  const linkedAnsweredReqIds = new Set(
    questions
      .filter((q) => q.status === 'answered' && q.related_requirement_id)
      .map((q) => q.related_requirement_id)
  )

  let confirmed = 0
  let unclear = 0
  let missing = 0
  let earned = 0
  const missingDetails = []
  const unclearDetails = []

  for (const r of requirements) {
    if (
      r.classification === 'Confirmed' ||
      r.resolution_status === 'resolved' ||
      (r.id && linkedAnsweredReqIds.has(r.id))
    ) {
      confirmed += 1
      earned += 1.0
    } else if (r.classification === 'Unclear') {
      unclear += 1
      earned += 0.45
      unclearDetails.push(r.description)
    } else {
      missing += 1
      missingDetails.push(r.description)
    }
  }

  const openQs = questions.filter((q) => q.status === 'unanswered').length
  const answeredQs = questions.filter((q) => q.status === 'answered').length
  const baseRatio = earned / total
  const unlinkedQs = questions.filter((q) => !q.related_requirement_id)
  const unlinkedAnswered = unlinkedQs.filter((q) => q.status === 'answered').length
  const bonusRatio =
    unlinkedQs.length > 0 && unlinkedAnswered > 0
      ? (unlinkedAnswered / unlinkedQs.length) * (1 - baseRatio) * 0.5
      : 0

  const percentage = Math.max(0, Math.min(100, Math.round((baseRatio + bonusRatio) * 100)))

  const suggestions = []
  if (missingDetails.length > 0) {
    suggestions.push(
      `Define ${missingDetails.length} missing decision(s): ${missingDetails.slice(0, 3).join(', ')}${
        missingDetails.length > 3 ? '...' : '.'
      }`
    )
  }
  if (unclearDetails.length > 0) {
    suggestions.push(
      `Clarify ${unclearDetails.length} vague requirement(s): ${unclearDetails.slice(0, 2).join(', ')}${
        unclearDetails.length > 2 ? '...' : '.'
      }`
    )
  }
  if (openQs > 0) {
    suggestions.push(
      `Answer ${openQs} open clarification question(s) and re-analyze to increase brief completeness.`
    )
  }
  if (suggestions.length === 0) {
    suggestions.push('All extracted requirements are confirmed and ready for development.')
  }

  return {
    percentage,
    confirmed,
    unclear,
    missing,
    total,
    openQuestions: openQs,
    answeredQuestions: answeredQs,
    missingDetails,
    unclearDetails,
    suggestions,
  }
}
