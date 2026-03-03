export const LOAN_CONSTANTS = {
  Reduced: {
    name: "Reduced",
    subtitle: "Interest decreases with each EMI payment",
    color: "#4CAF50",
    amount: {
      min: 500000,
      max: 6000000,
      step: 10000,
      label: "Loan Amount",
    },
    interest: {
      min: 6.5,
      max: 11,
      step: 0.1,
      label: "Rate of Interest (%)",
    },
    tenure: {
      min: 5,
      max: 30,
      step: 1,
      unit: "years",
      label: "Loan Tenure (Years)",
    },
    calculationMethod: "reducing",
  },
  Flat: {
    name: "Flat",
    subtitle: "Interest calculated on full principal amount",
    color: "#FF9800",
    amount: {
      min: 50000,
      max: 2000000,
      step: 10000,
      label: "Loan Amount",
    },
    interest: {
      min: 8.5,
      max: 18,
      step: 0.1,
      label: "Rate of Interest (%)",
    },
    tenure: {
      min: 12,
      max: 84,
      step: 1,
      unit: "months",
      label: "Loan Tenure (Months)",
    },
    calculationMethod: "flat",
  },
  SIP: {
    name: "SIP",
    subtitle: "Systematic Investment Plan calculator",
    color: "#2196F3",
    amount: {
      min: 500,
      max: 50000,
      step: 500,
      label: "Monthly Investment",
    },
    interest: {
      min: 5,
      max: 50,
      step: 0.5,
      label: "Expected Return (%)",
    },
    tenure: {
      min: 1,
      max: 50,
      step: 1,
      unit: "years",
      label: "Investment Period (Years)",
    },
    calculationMethod: "sip",
  },
  "SIP Step Up": {
    name: "SIP Step Up",
    subtitle: "SIP with annual step-up increase",
    color: "#00BCD4",
    amount: {
      min: 500,
      max: 50000,
      step: 500,
      label: "Initial Monthly Investment",
    },
    interest: {
      min: 5,
      max: 50,
      step: 0.5,
      label: "Expected Return (%)",
    },
    tenure: {
      min: 1,
      max: 50,
      step: 1,
      unit: "years",
      label: "Investment Period (Years)",
    },
    stepUp: {
      min: 1,
      max: 30,
      step: 1,
      label: "Annual Step Up (%)",
    },
    calculationMethod: "sip-stepup",
  },
  SWP: {
    name: "SWP",
    subtitle: "Systematic Withdrawal Plan calculator",
    color: "#9C27B0",
    amount: {
      min: 100000,
      max: 10000000,
      step: 50000,
      label: "Total Investment",
    },
    withdrawal: {
      min: 1000,
      max: 100000,
      step: 1000,
      label: "Monthly Withdrawal",
    },
    interest: {
      min: 5,
      max: 15,
      step: 0.5,
      label: "Expected Return (%)",
    },
    tenure: {
      min: 1,
      max: 30,
      step: 1,
      unit: "years",
      label: "Time Period (Years)",
    },
    calculationMethod: "swp",
  },
};

export const getLoanConfig = (loanType) => {
  return LOAN_CONSTANTS[loanType] || LOAN_CONSTANTS.Reduced;
};
