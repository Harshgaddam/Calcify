// Inflation Calculator
// Calculate future depreciated value based on inflation rate (money loses value over time)

export const calculateInflation = (currentCost, inflationRate, years) => {
  // Handle edge cases
  if (currentCost <= 0 || inflationRate < 0 || years <= 0) {
    return {
      futureValue: currentCost,
      totalInflation: 0,
      inflationPercentage: 0,
      annualizedInflation: 0,
    };
  }

  // For straight depreciation: Apply inflation rate directly each year
  // Future Value formula: Current Cost * (1 - inflation rate/100)^years
  const futureValue = currentCost * Math.pow(1 - inflationRate / 100, years);
  
  // Total depreciation amount (how much value is lost)
  const totalInflation = currentCost - futureValue;
  
  // Total depreciation percentage
  const inflationPercentage = ((currentCost - futureValue) / currentCost) * 100;
  
  // Annualized depreciation (same as input rate, but calculated for consistency)
  const annualizedInflation = inflationRate;

  return {
    futureValue,
    totalInflation,
    inflationPercentage,
    annualizedInflation,
    currentCost,
    years,
  };
};

// Generate monthly depreciation schedule
export const generateInflationSchedule = (currentCost, inflationRate, years) => {
  const months = years * 12;
  // Apply monthly depreciation rate (annual rate divided by 12)
  const monthlyDepreciationRate = inflationRate / 100 / 12;
  const schedule = [];
  
  let currentValue = currentCost;
  
  for (let month = 1; month <= months; month++) {
    const previousValue = currentValue;
    // Apply monthly depreciation: value decreases each month
    currentValue = currentValue * (1 - monthlyDepreciationRate);
    const monthlyDepreciation = previousValue - currentValue;
    const totalDepreciationToDate = currentCost - currentValue;
    const depreciationPercentageToDate = (totalDepreciationToDate / currentCost) * 100;
    
    schedule.push({
      key: month.toString(),
      month: `Month ${month}`,
      year: Math.ceil(month / 12),
      startValue: Math.round(previousValue),
      endValue: Math.round(currentValue),
      monthlyDepreciation: Math.round(monthlyDepreciation),
      totalDepreciation: Math.round(totalDepreciationToDate),
      depreciationPercentage: depreciationPercentageToDate.toFixed(2) + '%',
    });
  }

  return schedule;
};
