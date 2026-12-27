import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateCompleteness } from './completeness.js'

test('returns 0% when there are no requirements', () => {
  const res = calculateCompleteness([], [])
  assert.equal(res.percentage, 0)
  assert.equal(res.total, 0)
})

test('calculates weighted completeness and missing/unclear suggestions', () => {
  const reqs = [
    { classification: 'Confirmed', resolution_status: 'resolved', description: 'Product catalog' },
    { classification: 'Unclear', resolution_status: 'open', description: 'Modern design' },
    { classification: 'Missing', resolution_status: 'open', description: 'Payment gateway' },
  ]
  const qs = [{ status: 'unanswered' }]
  const res = calculateCompleteness(reqs, qs)
  // (1.0 + 0.45 + 0.0) / 3 = 48.33% -> 48%
  assert.equal(res.percentage, 48)
  assert.deepEqual(res.missingDetails, ['Payment gateway'])
  assert.deepEqual(res.unclearDetails, ['Modern design'])
  assert.equal(res.suggestions.length, 3)
})

test('reaches 100% when all requirements are confirmed or resolved', () => {
  const reqs = [
    { classification: 'Confirmed', resolution_status: 'resolved', description: 'A' },
    { classification: 'Unclear', resolution_status: 'resolved', description: 'B' },
  ]
  const res = calculateCompleteness(reqs, [])
  assert.equal(res.percentage, 100)
  assert.equal(res.missingDetails.length, 0)
})

test('immediately increases completeness when clarification questions are answered', () => {
  const reqs = [
    { id: 'r1', classification: 'Confirmed', resolution_status: 'resolved', description: 'Product catalog' },
    { id: 'r2', classification: 'Missing', resolution_status: 'open', description: 'Payment gateway' },
  ]
  const before = calculateCompleteness(reqs, [{ id: 'q1', status: 'unanswered', related_requirement_id: 'r2' }])
  const after = calculateCompleteness(reqs, [{ id: 'q1', status: 'answered', related_requirement_id: 'r2' }])
  assert.equal(before.percentage, 50)
  assert.equal(after.percentage, 100)
  assert.equal(after.answeredQuestions, 1)
  assert.equal(after.openQuestions, 0)
})
