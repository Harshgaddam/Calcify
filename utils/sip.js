// Regular SIP Calculation
// Systematic Investment Plan with fixed monthly investment

const toMonths = (tenure, tenureUnit = "years") =>
  tenureUnit === "months" ? tenure : tenure * 12;

const zeroReturn = (monthlyInvestment, months) => {
  const totalInvested = monthlyInvestment * months;
  return {
    futureValue: totalInvested,
    totalReturns: 0,
    totalInvested,
  };
};

export const calculateSIP = (amount, interestRate, months) => {
  // Convert annual rate to effective monthly rate using compound interest formula
  const monthlyRate = Math.pow(1 + interestRate / 100, 1 / 12) - 1;

  // 0% return case
  if (monthlyRate === 0) {
    return zeroReturn(amount, months);
  }

  const futureValue =
    amount *
    ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) *
    (1 + monthlyRate);

  const totalInvested = amount * months;
  const totalReturns = futureValue - totalInvested;

  return { futureValue, totalReturns, totalInvested };
};
