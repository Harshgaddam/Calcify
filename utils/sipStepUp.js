// SIP Step-Up Calculation
// Systematic Investment Plan with annual step-up increase

const toMonths = (tenure, tenureUnit = "years") =>
  tenureUnit === "months" ? tenure : tenure * 12;

export const calculateSIPStepUp = (
  amount,
  interestRate,
  months,
  stepUpRate = 0,
) => {
  // Convert annual rate to effective monthly rate using compound interest formula
  const monthlyRate = Math.pow(1 + interestRate / 100, 1 / 12) - 1;
  const annualStepUp = stepUpRate / 100;

  let futureValue = 0;
  let totalInvested = 0;

  // Calculate investment for each month
  for (let m = 0; m < months; m++) {
    const yearIndex = Math.floor(m / 12);
    // Apply step-up percentage for each completed year
    const monthlyInvestment = amount * Math.pow(1 + annualStepUp, yearIndex);

    totalInvested += monthlyInvestment;

    // Calculate compound interest for remaining months
    const remainingMonths = months - m;

    // Apply compound interest only if return > 0
    if (monthlyRate > 0) {
      futureValue += monthlyInvestment * Math.pow(1 + monthlyRate, remainingMonths);
    } else {
      futureValue += monthlyInvestment;
    }
  }

  const totalReturns = futureValue - totalInvested;

  return { futureValue, totalReturns, totalInvested };
};
