// ---------------------- Helpers ----------------------

const calculateEMI = (principal, monthlyRate, tenure) => {
  if (monthlyRate === 0) return principal / tenure;

  const rateFactor = Math.pow(1 + monthlyRate, tenure);

  return (principal * monthlyRate * rateFactor) / (rateFactor - 1);
};

const resolveAmount = (value, base) => {
  if (typeof value === "string" && value.includes("%")) {
    return (parseFloat(value) / 100) * base;
  }

  return Number(value) || 0;
};

const calculateCharges = (amount, charge, mode) => {
  if (!charge) return 0;

  return mode === "percent" ? amount * (charge / 100) : charge;
};

const clampInteger = (value, fallback, min, max) => {
  const parsed = Math.floor(Number(value));

  if (!Number.isFinite(parsed)) return fallback;

  return Math.max(min, Math.min(max, parsed));
};

// ---------------------- Prepayment Scheduling ----------------------

// Simulation assumes loan month 1 is January.

const getFirstPaymentMonth = (type, selectedMonth, periodTiming) => {
  if (type === "quarterly") {
    return periodTiming === "end" ? 3 : 1;
  }

  if (type === "halfyearly") {
    return periodTiming === "end" ? 6 : 1;
  }

  return clampInteger(selectedMonth, 1, 1, 12);
};

// Step applies ONLY to yearly.
// All other frequencies are consecutive.

const getPrepaymentIntervalMonths = (type, step) => {
  switch (type) {
    case "monthly":
      return 1;

    case "quarterly":
      return 3;

    case "halfyearly":
      return 6;

    case "yearly":
      return clampInteger(step, 1, 1, 100) * 12;

    default:
      return 0;
  }
};

const shouldPrepay = ({
  type,
  month,
  firstPaymentMonth,
  intervalMonths,
  durationEndMonth,
}) => {
  if (month < firstPaymentMonth || month > durationEndMonth) {
    return false;
  }

  if (type === "lumpsum") {
    return month === firstPaymentMonth;
  }

  return (
    intervalMonths > 0 && (month - firstPaymentMonth) % intervalMonths === 0
  );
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
  refinanceChargeMode = "amount",
  prepaymentMonth = 1,
  prepaymentDurationYears = 5,
  prepaymentStep = 1,
  prepaymentPeriodTiming = "start",
  lumpsumEntries = [],
) => {
  const safePrincipal = Math.max(0, Number(principal) || 0);

  const safeTenure = clampInteger(tenureMonths, 1, 1, 1200);

  const monthlyRate = (Number(annualRate) || 0) / 12 / 100;

  const resolvedPrepayment = resolveAmount(prepaymentAmount, safePrincipal);

  // Prepare individual lumpsum payments.
  // Year 1 / January = loan month 1.

  const lumpsumPaymentsByMonth = new Map();

  if (prepaymentType === "lumpsum" && Array.isArray(lumpsumEntries)) {
    lumpsumEntries.forEach((entry) => {
      const year = clampInteger(entry?.year, 0, 1, 100);
      const selectedMonth = clampInteger(entry?.month, 0, 1, 12);

      // Maximum ₹10 lakh per entry
      const amount = Math.min(1000000, Math.max(0, Number(entry?.amount) || 0));

      const paymentMonth = (year - 1) * 12 + selectedMonth;

      // Ignore invalid entries or entries beyond remaining tenure
      if (
        year > 0 &&
        selectedMonth > 0 &&
        amount > 0 &&
        paymentMonth <= safeTenure
      ) {
        const existing = lumpsumPaymentsByMonth.get(paymentMonth) || [];

        existing.push(amount);

        lumpsumPaymentsByMonth.set(paymentMonth, existing);
      }
    });
  }

  // First payment month
  const firstPaymentMonth = getFirstPaymentMonth(
    prepaymentType,
    prepaymentMonth,
    prepaymentPeriodTiming,
  );

  // Duration
  const durationYears = clampInteger(prepaymentDurationYears, 1, 1, 100);

  // Duration starts from the first scheduled payment.
  // For example, April + 2 years means April through March
  // of the following year, then another 12-month cycle.

  const durationEndMonth =
    prepaymentType === "lumpsum"
      ? firstPaymentMonth
      : firstPaymentMonth + durationYears * 12 - 1;

  // Calculate interval
  // Step is relevant only for Yearly.

  const intervalMonths = getPrepaymentIntervalMonths(
    prepaymentType,
    prepaymentType === "yearly" ? prepaymentStep : 1,
  );

  // Original EMI
  const originalEmi = calculateEMI(safePrincipal, monthlyRate, safeTenure);

  const originalTotalPayment = originalEmi * safeTenure;

  const originalTotalInterest = originalTotalPayment - safePrincipal;

  let balance = safePrincipal;

  let month = 0;

  // Keep EMI constant and reduce tenure.
  const emi = originalEmi;

  let cumulativeInterest = 0;
  let cumulativePrincipal = 0;

  let totalPrepayment = 0;
  let totalPenalty = 0;
  let totalRefinance = 0;

  const schedule = [];

  // ---------------------- Monthly Calculation ----------------------

  while (balance > 0.000001 && month < safeTenure) {
    month++;

    const openingBalance = balance;

    // 1. Calculate monthly interest
    const interest = openingBalance * monthlyRate;

    // 2. Calculate regular EMI
    const actualEmi = Math.min(emi, openingBalance + interest);

    // 3. Calculate EMI principal component
    const principalPayment = Math.min(
      Math.max(0, actualEmi - interest),
      openingBalance,
    );

    // 4. Deduct regular EMI principal
    const balanceAfterEmi = Math.max(0, openingBalance - principalPayment);

    let monthlyPrepayment = 0;
    let monthlyPenalty = 0;
    let monthlyRefinance = 0;

    // 5. Check whether prepayment is due
    const paymentIsDue = shouldPrepay({
      type: prepaymentType,
      month,
      firstPaymentMonth,
      intervalMonths,
      durationEndMonth,
    });

    let balanceAfterPrepayments = balanceAfterEmi;

    if (prepaymentType === "lumpsum") {
      // Get all lumpsum entries scheduled for this month.
      const scheduledAmounts = lumpsumPaymentsByMonth.get(month) || [];

      // Multiple entries can exist in the same year/month.
      scheduledAmounts.forEach((scheduledAmount) => {
        if (balanceAfterPrepayments <= 0) return;

        // Never prepay more than the available loan balance.
        const appliedAmount = Math.min(
          scheduledAmount,
          balanceAfterPrepayments,
        );

        const penaltyAmount = calculateCharges(
          appliedAmount,
          prepaymentPenalty,
          prepaymentPenaltyMode,
        );

        const refinanceAmount = calculateCharges(
          appliedAmount,
          refinanceCharge,
          refinanceChargeMode,
        );

        const effectiveReduction = Math.max(
          0,
          appliedAmount - penaltyAmount - refinanceAmount,
        );

        monthlyPrepayment += appliedAmount;
        monthlyPenalty += penaltyAmount;
        monthlyRefinance += refinanceAmount;

        totalPrepayment += appliedAmount;
        totalPenalty += penaltyAmount;
        totalRefinance += refinanceAmount;

        balanceAfterPrepayments = Math.max(
          0,
          balanceAfterPrepayments -
            Math.min(effectiveReduction, balanceAfterPrepayments),
        );
      });
    } else if (
      paymentIsDue &&
      resolvedPrepayment > 0 &&
      balanceAfterPrepayments > 0
    ) {
      // Existing recurring prepayment logic
      monthlyPrepayment = Math.min(resolvedPrepayment, balanceAfterPrepayments);

      monthlyPenalty = calculateCharges(
        monthlyPrepayment,
        prepaymentPenalty,
        prepaymentPenaltyMode,
      );

      monthlyRefinance = calculateCharges(
        monthlyPrepayment,
        refinanceCharge,
        refinanceChargeMode,
      );

      totalPrepayment += monthlyPrepayment;
      totalPenalty += monthlyPenalty;
      totalRefinance += monthlyRefinance;

      const effectiveReduction = Math.max(
        0,
        monthlyPrepayment - monthlyPenalty - monthlyRefinance,
      );

      balanceAfterPrepayments = Math.max(
        0,
        balanceAfterPrepayments -
          Math.min(effectiveReduction, balanceAfterPrepayments),
      );
    }

    balance = balanceAfterPrepayments;

    // 6. Apply prepayment after current month's EMI
    if (paymentIsDue && resolvedPrepayment > 0 && balanceAfterEmi > 0) {
      monthlyPrepayment = Math.min(resolvedPrepayment, balanceAfterEmi);

      monthlyPenalty = calculateCharges(
        monthlyPrepayment,
        prepaymentPenalty,
        prepaymentPenaltyMode,
      );

      monthlyRefinance = calculateCharges(
        monthlyPrepayment,
        refinanceCharge,
        refinanceChargeMode,
      );

      totalPrepayment += monthlyPrepayment;
      totalPenalty += monthlyPenalty;
      totalRefinance += monthlyRefinance;
    }

    // 7. Apply effective prepayment
    // Preserve the existing penalty/refinance treatment.

    const effectiveReduction = Math.max(
      0,
      monthlyPrepayment - monthlyPenalty - monthlyRefinance,
    );

    balance = Math.max(
      0,
      balanceAfterEmi - Math.min(effectiveReduction, balanceAfterEmi),
    );

    // 8. Update cumulative values
    cumulativeInterest += interest;
    cumulativePrincipal += principalPayment;

    // 9. Add monthly schedule entry
    schedule.push({
      key: month.toString(),
      month,

      emi: Math.round(actualEmi),

      principal: Math.round(principalPayment),

      interest: Math.round(interest),

      prepayment: Math.round(monthlyPrepayment),

      penalty: Math.round(monthlyPenalty),

      refinance: Math.round(monthlyRefinance),

      balance: Math.round(balance),

      cumulativeInterest: Math.round(cumulativeInterest),

      cumulativePrincipal: Math.round(cumulativePrincipal),
    });
  }

  // ---------------------- Final Results ----------------------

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
      Math.max(0, originalTotalInterest - cumulativeInterest),
    ),

    timeSavedMonths: safeTenure - month,

    originalTenure: safeTenure,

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
  refinanceChargeMode = "amount",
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
    prepaymentPenaltyMode,
  );

  const refinance = calculateCharges(
    prepaymentNeeded,
    refinanceCharge,
    refinanceChargeMode,
  );

  const originalTotalPayment = emi * tenureMonths;

  const originalTotalInterest = originalTotalPayment - principal;

  return {
    prepaymentNeeded: Math.round(prepaymentNeeded),

    desiredTenure: desiredTenureMonths,

    interestPaid: Math.round(interestPaid),

    interestSaved: Math.round(
      Math.max(0, originalTotalInterest - interestPaid),
    ),

    timeSavedMonths: tenureMonths - desiredTenureMonths,

    totalPenalty: Math.round(penalty),

    totalRefinance: Math.round(refinance),

    totalAdditionalCharges: Math.round(penalty + refinance),

    originalTotalInterest: Math.round(originalTotalInterest),

    originalEmi: Math.round(emi),
  };
};
