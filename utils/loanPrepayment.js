// ---------------------- Helpers ----------------------

const calculateEMI = (principal, monthlyRate, tenure) => {
  if (monthlyRate === 0) return principal / tenure;

  return (
    (principal * monthlyRate * Math.pow(1 + monthlyRate, tenure)) /
    (Math.pow(1 + monthlyRate, tenure) - 1)
  );
};

const resolveAmount = (value, base) => {
  if (typeof value === "string" && value.includes("%")) {
    return (parseFloat(value) / 100) * base;
  }
  return value || 0;
};

const calculateCharges = (amount, charge, mode) => {
  if (!charge) return 0;
  return mode === "percent" ? amount * (charge / 100) : charge;
};

const shouldPrepay = (type, month) => {
  if (type === "monthly") return month >= 1; // Every month starting from month 1
  if (type === "quarterly") return month >= 1 && (month - 1) % 3 === 0; // Months 1, 4, 7, 10...
  if (type === "yearly") return month >= 1 && (month - 1) % 12 === 0; // Months 1, 13, 25, 37...
  return false;
};

const calculateEffectiveReduction = (prepayment, penalty, penaltyMode) => {
  if (!penalty) return prepayment;
  const penaltyAmount = calculateCharges(prepayment, penalty, penaltyMode);
  return prepayment - penaltyAmount; // Net reduction after penalty
};

// ---------------------- Main Calculator ----------------------

export const calculateLoanPrepayment = (
  principal,
  annualRate,
  tenureMonths,
  prepaymentAmount = 0,
  prepaymentType = "lumpsum",
  prepaymentPenalty = 0,
  prepaymentPenaltyMode = "amount",
  refinanceCharge = 0,
  refinanceChargeMode = "amount"
) => {
  const monthlyRate = annualRate / 12 / 100;
  const resolvedPrepayment = resolveAmount(prepaymentAmount, principal);

  // Calculate original EMI and values for comparison
  const originalEmi = calculateEMI(principal, monthlyRate, tenureMonths);
  const originalTotalPayment = originalEmi * tenureMonths;
  const originalTotalInterest = originalTotalPayment - principal;

  let balance = principal;
  let month = 0;
  let emi = originalEmi; // Keep EMI constant, reduce tenure instead

  let cumulativeInterest = 0;
  let cumulativePrincipal = 0;
  let totalPrepayment = 0;
  let totalPenalty = 0;
  let totalRefinance = 0;

  const schedule = [];

  while (balance > 0 && month < tenureMonths) {
    month++;

    const interest = balance * monthlyRate;
    let principalPayment = emi - interest;
    
    // Handle final payment - if principalPayment exceeds balance, adjust it
    if (principalPayment > balance) {
      principalPayment = balance;
    }

    let monthlyPrepayment = 0;
    let monthlyPenalty = 0;
    let monthlyRefinance = 0;

    // Handle lumpsum prepayment during first month
    if (prepaymentType === "lumpsum" && resolvedPrepayment > 0 && month === 1) {
      const penaltyAmount = calculateCharges(
        resolvedPrepayment,
        prepaymentPenalty,
        prepaymentPenaltyMode
      );
      
      const refinanceAmount = calculateCharges(
        resolvedPrepayment,
        refinanceCharge,
        refinanceChargeMode
      );
      
      monthlyPrepayment = resolvedPrepayment;
      monthlyPenalty = penaltyAmount;
      monthlyRefinance = refinanceAmount;
      
      totalPrepayment += resolvedPrepayment;
      totalPenalty += penaltyAmount;
      totalRefinance += refinanceAmount;
    }

    // Handle periodic prepayments
    if (prepaymentType !== "lumpsum" && shouldPrepay(prepaymentType, month)) {
      // Only prepay if there's enough balance after regular EMI payment
      const availableBalance = balance - principalPayment;
      if (availableBalance > 0) {
        monthlyPrepayment = Math.min(resolvedPrepayment, availableBalance);

        if (monthlyPrepayment > 0) {
          monthlyPenalty = calculateCharges(
            monthlyPrepayment,
            prepaymentPenalty,
            prepaymentPenaltyMode
          );

          monthlyRefinance = calculateCharges(
            monthlyPrepayment,
            refinanceCharge,
            refinanceChargeMode
          );

          totalPrepayment += monthlyPrepayment;
          totalPenalty += monthlyPenalty;
          totalRefinance += monthlyRefinance;
          
          // When there are penalties, the effective reduction is less
          // This means the loan takes longer to pay off
        }
      }
    }

    // Apply regular EMI payment to balance
    balance -= principalPayment;
    
    // Apply prepayment to balance (reduced by penalty if any)
    if (monthlyPrepayment > 0) {
      const effectiveReduction = monthlyPrepayment - monthlyPenalty - monthlyRefinance;
      balance -= effectiveReduction;
    }
    
    // Charges are paid separately and increase total cost but don't affect balance

    cumulativeInterest += interest;
    cumulativePrincipal += principalPayment;

    schedule.push({
      key: month.toString(),
      month,
      emi: Math.round(emi),
      principal: Math.round(principalPayment),
      interest: Math.round(interest),
      prepayment: Math.round(monthlyPrepayment),
      penalty: Math.round(monthlyPenalty),
      refinance: Math.round(monthlyRefinance),
      balance: Math.round(Math.max(0, balance)),
      cumulativeInterest: Math.round(cumulativeInterest),
      cumulativePrincipal: Math.round(cumulativePrincipal),
    });
  }

  const totalAdditionalCharges = totalPenalty + totalRefinance;
  const totalPayment =
    cumulativePrincipal +
    cumulativeInterest +
    totalPrepayment +
    totalAdditionalCharges;

  return {
    schedule,

    totalInterest: Math.round(cumulativeInterest),
    totalPrincipal: Math.round(cumulativePrincipal),

    totalPrepayment: Math.round(totalPrepayment),
    totalPenalty: Math.round(totalPenalty),
    totalRefinance: Math.round(totalRefinance),
    totalAdditionalCharges: Math.round(totalAdditionalCharges),

    totalPayment: Math.round(totalPayment),

    interestSaved: Math.round(
      Math.max(0, originalTotalInterest - cumulativeInterest)
    ),

    timeSavedMonths: tenureMonths - month,

    originalTenure: tenureMonths,
    actualTenure: month,

    originalTotalInterest: Math.round(originalTotalInterest),
    originalTotalPayment: Math.round(originalTotalPayment),
  };
};

// ---------------------- Desired Tenure Calculator ----------------------

export const calculatePrepaymentForDesiredTenure = (
  principal,
  annualRate,
  tenureMonths,
  desiredTenureMonths,
  prepaymentPenalty = 0,
  prepaymentPenaltyMode = "amount",
  refinanceCharge = 0,
  refinanceChargeMode = "amount"
) => {
  const monthlyRate = annualRate / 12 / 100;

  const emi = calculateEMI(principal, monthlyRate, tenureMonths);

  let balance = principal;
  let interestPaid = 0;

  for (let i = 1; i <= desiredTenureMonths; i++) {
    const interest = balance * monthlyRate;
    const principalPayment = Math.min(emi - interest, balance);

    balance -= principalPayment;
    interestPaid += interest;

    if (balance <= 0) break;
  }

  const prepaymentNeeded = principal - balance;

  const penalty = calculateCharges(
    prepaymentNeeded,
    prepaymentPenalty,
    prepaymentPenaltyMode
  );

  const refinance = calculateCharges(
    prepaymentNeeded,
    refinanceCharge,
    refinanceChargeMode
  );

  const originalTotalPayment = emi * tenureMonths;
  const originalTotalInterest = originalTotalPayment - principal;

  return {
    prepaymentNeeded: Math.round(prepaymentNeeded),

    desiredTenure: desiredTenureMonths,

    interestPaid: Math.round(interestPaid),
    interestSaved: Math.round(
      Math.max(0, originalTotalInterest - interestPaid)
    ),

    timeSavedMonths: tenureMonths - desiredTenureMonths,

    totalPenalty: Math.round(penalty),
    totalRefinance: Math.round(refinance),
    totalAdditionalCharges: Math.round(penalty + refinance),

    originalTotalInterest: Math.round(originalTotalInterest),
    originalEmi: Math.round(emi),
  };
};