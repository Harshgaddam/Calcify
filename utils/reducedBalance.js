// Reducing Balance Loan Calculation
// Interest calculated on decreasing principal amount

export const calculateReducingBalance = (amount, interestRate, months) => {
  const monthlyRate = interestRate / 12 / 100;

  // If interest = 0 → simple division
  if (monthlyRate === 0) {
    const emi = amount / months;
    return {
      emi,
      totalInterest: 0,
      totalPayment: amount,
    };
  }

  const emi =
    (amount * monthlyRate * Math.pow(1 + monthlyRate, months)) /
    (Math.pow(1 + monthlyRate, months) - 1);

  const totalPayment = emi * months;
  const totalInterest = totalPayment - amount;

  return { emi, totalInterest, totalPayment };
};
