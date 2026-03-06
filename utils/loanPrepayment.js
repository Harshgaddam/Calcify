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
  if (type === "monthly") return month > 1;
  if (type === "quarterly") return month > 1 && month % 3 === 1;
  if (type === "yearly") return month > 1 && month % 12 === 1;
  return false;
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

  const emi = calculateEMI(principal, monthlyRate, tenureMonths);

  const originalTotalPayment = emi * tenureMonths;
  const originalTotalInterest = originalTotalPayment - principal;

  let balance = principal;
  let month = 0;

  let cumulativeInterest = 0;
  let cumulativePrincipal = 0;
  let totalPrepayment = 0;
  let totalPenalty = 0;
  let totalRefinance = 0;

  const resolvedPrepayment = resolveAmount(prepaymentAmount, principal);

  // Lumpsum immediately
  if (prepaymentType === "lumpsum" && resolvedPrepayment > 0) {
    balance -= resolvedPrepayment;
    totalPrepayment += resolvedPrepayment;

    totalPenalty += calculateCharges(
      resolvedPrepayment,
      prepaymentPenalty,
      prepaymentPenaltyMode
    );

    totalRefinance += calculateCharges(
      resolvedPrepayment,
      refinanceCharge,
      refinanceChargeMode
    );
  }

  const schedule = [];

  while (balance > 0 && month < tenureMonths) {
    month++;

    const interest = balance * monthlyRate;
    let principalPayment = Math.min(emi - interest, balance);

    let monthlyPrepayment = 0;
    let monthlyPenalty = 0;
    let monthlyRefinance = 0;

    if (prepaymentType !== "lumpsum" && shouldPrepay(prepaymentType, month)) {
      monthlyPrepayment = Math.min(resolvedPrepayment, balance);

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

      balance -= monthlyPrepayment;

      totalPrepayment += monthlyPrepayment;
      totalPenalty += monthlyPenalty;
      totalRefinance += monthlyRefinance;

      principalPayment += monthlyPrepayment;
    }

    balance -= principalPayment;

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