// SWP (Systematic Withdrawal Plan) Calculation
// Calculate how long your investment will last with regular withdrawals

const toMonths = (tenure, tenureUnit = "years") =>
  tenureUnit === "months" ? tenure : tenure * 12;

export const calculateSWP = (totalInvestment, monthlyWithdrawal, annualReturnRate, tenureMonths) => {
  // Convert annual rate to effective monthly rate using compound interest formula
  const monthlyRate = Math.pow(1 + annualReturnRate / 100, 1 / 12) - 1;

  // If no returns, simple calculation
  if (monthlyRate === 0) {
    const totalWithdrawn = Math.min(monthlyWithdrawal * tenureMonths, totalInvestment);
    const finalValue = Math.max(0, totalInvestment - totalWithdrawn);
    const totalReturns = 0;
    
    return {
      totalInvestment,
      totalWithdrawn,
      finalValue,
      totalReturns,
    };
  }

  // Calculate remaining value after withdrawals with returns
  let remainingValue = totalInvestment;
  let totalWithdrawn = 0;
  
  for (let month = 1; month <= tenureMonths; month++) {
    // Apply returns first
    remainingValue = remainingValue * (1 + monthlyRate);
    
    // Then withdraw
    const withdrawalAmount = Math.min(monthlyWithdrawal, remainingValue);
    remainingValue = remainingValue - withdrawalAmount;
    totalWithdrawn += withdrawalAmount;
    
    // If investment is depleted, break
    if (remainingValue <= 0) {
      remainingValue = 0;
      break;
    }
  }

  const finalValue = remainingValue;
  const totalReturns = finalValue - (totalInvestment - totalWithdrawn);

  return {
    totalInvestment,
    totalWithdrawn,
    finalValue,
    totalReturns,
  };
};
