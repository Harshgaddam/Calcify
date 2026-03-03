// CAGR (Compound Annual Growth Rate) Calculation
// Calculate the annual growth rate of an investment over time

const toMonths = (tenure, tenureUnit = "years") =>
  tenureUnit === "months" ? tenure : tenure * 12;

export const calculateCAGR = (initialInvestment, finalValue, tenureYears) => {
  // Handle edge cases
  if (initialInvestment <= 0 || finalValue <= 0 || tenureYears <= 0) {
    return {
      cagr: 0,
      totalReturns: 0,
      totalAppreciation: 0,
      annualizedReturn: 0,
    };
  }

  // CAGR formula: ((Final Value / Initial Investment)^(1/n)) - 1
  // where n is the number of years
  const cagr = Math.pow(finalValue / initialInvestment, 1 / tenureYears) - 1;
  
  // Total returns in percentage
  const totalReturns = ((finalValue - initialInvestment) / initialInvestment) * 100;
  
  // Total appreciation amount
  const totalAppreciation = finalValue - initialInvestment;
  
  // Annualized return amount (average per year)
  const annualizedReturn = totalAppreciation / tenureYears;

  return {
    cagr: cagr * 100, // Convert to percentage
    totalReturns,
    totalAppreciation,
    annualizedReturn,
    initialInvestment,
    finalValue,
    tenureYears,
  };
};

// Generate monthly appreciation schedule
export const generateCAGRSchedule = (initialInvestment, finalValue, annualRate, tenureYears) => {
  const months = tenureYears * 12;
  const monthlyRate = Math.pow(1 + annualRate / 100, 1 / 12) - 1;
  const schedule = [];
  
  let currentValue = initialInvestment;
  const expectedFinalValue = initialInvestment * Math.pow(1 + annualRate / 100, tenureYears);
  
  for (let month = 1; month <= months; month++) {
    const previousValue = currentValue;
    currentValue = currentValue * (1 + monthlyRate);
    const monthlyAppreciation = currentValue - previousValue;
    const totalAppreciationToDate = currentValue - initialInvestment;
    const appreciationPercentage = (totalAppreciationToDate / initialInvestment) * 100;
    
    schedule.push({
      key: month.toString(),
      month: `Month ${month}`,
      year: Math.ceil(month / 12),
      startValue: Math.round(previousValue),
      endValue: Math.round(currentValue),
      monthlyAppreciation: Math.round(monthlyAppreciation),
      totalAppreciation: Math.round(totalAppreciationToDate),
      appreciationPercentage: appreciationPercentage.toFixed(2) + '%',
      cagrToDate: Math.pow(currentValue / initialInvestment, 12 / month) - 1,
    });
  }

  return schedule;
};
