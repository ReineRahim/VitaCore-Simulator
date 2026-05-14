function ratio(n, d) {
  if (d === null || d === undefined || d === 0) return null;
  if (n === null || n === undefined) return null;
  return n / d;
}

function bandFromScore(score) {
  if (score === null || score === undefined) return null;
  if (score >= 90) return '90-100';
  if (score >= 75) return '75-89';
  if (score >= 60) return '60-74';
  return 'below 60';
}

function buildAnalysis(payload) {
  const {
    completionTimeSeconds,
    totalActions,
    wrongActions,
    criticalMistakes,
    repeatedWrongActions,
    helpRequests,
    completedCriticalSteps,
    totalCriticalSteps,
    finalScore,
    passed,
    actionOrderQuality,
  } = payload;

  const strengths = [];
  const weaknesses = [];
  const flags = [];

  const criticalRatio = ratio(completedCriticalSteps, totalCriticalSteps);
  const accuracy = totalActions ? 1 - (wrongActions || 0) / totalActions : null;

  // Performance level rules (simple and explainable)
  let performanceLevel = 'Good';
  if (criticalMistakes && criticalMistakes >= 2) {
    performanceLevel = 'Unsafe';
    flags.push('Unsafe pattern detected');
  } else if (passed === false) {
    performanceLevel = 'Needs Improvement';
  } else if (finalScore >= 90 && (wrongActions || 0) <= 1 && (criticalMistakes || 0) === 0) {
    performanceLevel = 'Excellent';
  } else if (finalScore >= 75 && (criticalMistakes || 0) <= 1) {
    performanceLevel = 'Good';
  } else {
    performanceLevel = 'Needs Improvement';
  }

  // Strengths
  if (criticalRatio !== null && criticalRatio >= 0.8) strengths.push('Completed most critical steps successfully');
  if (accuracy !== null && accuracy >= 0.85) strengths.push('Maintained good action accuracy');
  if ((helpRequests || 0) === 0) strengths.push('Reached scenario completion with minimal support');
  if ((wrongActions || 0) === 0 && (criticalMistakes || 0) === 0) strengths.push('Handled key priorities effectively');

  // Weaknesses
  if (criticalRatio !== null && criticalRatio < 0.6) weaknesses.push('Missed important required steps');
  if ((repeatedWrongActions || 0) >= 2) weaknesses.push('Repeated incorrect actions');
  if ((helpRequests || 0) >= 2) weaknesses.push('Relied heavily on help prompts');
  if ((criticalMistakes || 0) > 0) weaknesses.push('Critical mistakes observed');

  // Flags
  if (accuracy !== null && accuracy < 0.6) flags.push('Low prioritization/accuracy');
  if ((completionTimeSeconds || 0) > 600) flags.push('High hesitation or delays');
  if ((repeatedWrongActions || 0) >= 3) flags.push('Repeated unsafe choices');

  const suggestedBand = bandFromScore(finalScore);
  const summaryText = (() => {
    if (performanceLevel === 'Excellent') return 'Strong control of the scenario with minimal mistakes.';
    if (performanceLevel === 'Good') return 'Completed scenario with acceptable mistakes; continue refining speed and accuracy.';
    if (performanceLevel === 'Needs Improvement') return 'Hesitation or mistakes noted; review prioritization and key steps.';
    return 'Safety-related weaknesses detected; instructor review required before progression.';
  })();

  return {
    performanceLevel,
    strengths,
    weaknesses,
    flags,
    summaryText,
    suggestedBand,
  };
}

module.exports = { buildAnalysis };
