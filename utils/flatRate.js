// Flat Rate Loan Calculation
// Interest calculated on full principal amount for entire tenure

export const calculateFlatRate = (amount, interestRate, months) => {
  const years = months / 12;

  const totalInterest = (amount * interestRate * years) / 100;
  const totalPayment = amount + totalInterest;
  const emi = totalPayment / months;

  return { emi, totalInterest, totalPayment };
};
