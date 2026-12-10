import Slider from "@react-native-community/slider";
import { useRoute } from "@react-navigation/native";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Text, TextInput, useTheme } from "react-native-paper";
import { getLoanConfig } from "../data/constants";
import { calculateCAGR } from "../utils/cagr";
import { formatINR, parseINR } from "../utils/common";
import { calculateFlatRate } from "../utils/flatRate";
import {
  calculateInflation,
  generateInflationSchedule,
} from "../utils/inflation";
import { calculateReducingBalance } from "../utils/reducedBalance";
import { calculateSIP } from "../utils/sip";
import { calculateSIPStepUp } from "../utils/sipStepUp";
import { calculateSWP } from "../utils/swp";
import LoanPrepaymentCalculator from "../widgets/calculator/LoanPrepaymentCalculator";
import ChartWidget from "../widgets/chart/ChartWidget";
import DataTableComponent from "../widgets/grid/DataTable";

export default function Calculator() {
  const theme = useTheme();
  const route = useRoute();
  const { item } = route.params || {};
  const loanType = item?.title || "Reduced";

  const loanConfig = getLoanConfig(loanType);
  const tileColor = item?.color || loanConfig.color;

  const {
    amount: amountConfig,
    interest: interestConfig,
    tenure: tenureConfig,
    withdrawal: withdrawalConfig,
    initial: initialConfig,
    final: finalConfig,
    current: currentConfig,
    inflation: inflationConfig,
  } = loanConfig;
  const {
    min: minAmount,
    max: maxAmount,
    step: amountStep,
  } = amountConfig || { min: 500, max: 50000, step: 500 };
  const {
    min: minInterest,
    max: maxInterest,
    step: interestStep,
  } = interestConfig || { min: 5, max: 15, step: 0.5 };
  const {
    min: minTenure,
    max: maxTenure,
    step: tenureStep,
    unit: tenureUnit,
  } = tenureConfig || { min: 1, max: 30, step: 1, unit: "years" };
  const {
    min: minWithdrawal,
    max: maxWithdrawal,
    step: withdrawalStep,
  } = withdrawalConfig || {};
  const {
    min: minInitial,
    max: maxInitial,
    step: initialStep,
  } = initialConfig || {};
  const { min: minFinal, max: maxFinal, step: finalStep } = finalConfig || {};
  const {
    min: minCurrent,
    max: maxCurrent,
    step: currentStep,
  } = currentConfig || {};
  const {
    min: minInflation,
    max: maxInflation,
    step: inflationStep,
  } = inflationConfig || {};

  const [amount, setAmount] = useState(minAmount);
  const [text, setText] = useState(formatINR(minAmount));
  const [interestRate, setInterestRate] = useState(minInterest);
  const [tenure, setTenure] = useState(minTenure);
  const [stepUpRate, setStepUpRate] = useState(loanConfig.stepUp?.min || 0);
  const [stepUpText, setStepUpText] = useState(
    (loanConfig.stepUp?.min || 0).toString(),
  );
  const [interestText, setInterestText] = useState(minInterest.toString());
  const [tenureText, setTenureText] = useState(minTenure.toString());
  const [withdrawal, setWithdrawal] = useState(minWithdrawal ?? 1000);
  const [withdrawalText, setWithdrawalText] = useState(
    formatINR(minWithdrawal ?? 1000),
  );
  const [initialInvestment, setInitialInvestment] = useState(
    minInitial ?? 10000,
  );
  const [initialText, setInitialText] = useState(
    formatINR(minInitial ?? 10000),
  );
  const [finalInvestment, setFinalInvestment] = useState(minFinal ?? 10000);
  const [finalText, setFinalText] = useState(formatINR(minFinal ?? 10000));
  const [currentCost, setCurrentCost] = useState(minCurrent ?? 1000);
  const [currentText, setCurrentText] = useState(formatINR(minCurrent ?? 1000));
  const [inflationRate, setInflationRate] = useState(minInflation ?? 5);
  const [inflationText, setInflationText] = useState(
    (minInflation ?? 5).toString(),
  );
  const [amountError, setAmountError] = useState(false);
  const [interestError, setInterestError] = useState(false);
  const [tenureError, setTenureError] = useState(false);
  const [stepUpError, setStepUpError] = useState(false);
  const [withdrawalError, setWithdrawalError] = useState(false);
  const [initialError, setInitialError] = useState(false);
  const [finalError, setFinalError] = useState(false);
  const [currentError, setCurrentError] = useState(false);
  const [inflationError, setInflationError] = useState(false);

  // Generate EMI Schedule Data
  const generateEMISchedule = (principal, annualRate, tenureMonths) => {
    const monthlyRate = annualRate / 12 / 100;
    const emi =
      (principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) /
      (Math.pow(1 + monthlyRate, tenureMonths) - 1);

    let balance = principal;
    const schedule = [];

    for (let month = 1; month <= tenureMonths; month++) {
      const interestPayment = balance * monthlyRate;
      const principalPayment = emi - interestPayment;
      balance -= principalPayment;

      schedule.push({
        key: month.toString(),
        month: `Month ${month}`,
        emi: Math.round(emi),
        principal: Math.round(principalPayment),
        interest: Math.round(interestPayment),
        balance: Math.round(Math.max(0, balance)),
      });
    }

    return schedule;
  };

  // Generate SIP Returns Data
  const generateSIPReturns = (monthlyAmount, annualRate, tenureMonths) => {
    const monthlyRate = annualRate / 12 / 100;
    const returns = [];
    let totalInvested = 0;

    for (let month = 1; month <= tenureMonths; month++) {
      totalInvested += monthlyAmount;

      // Calculate future value of all investments made so far
      let futureValue = 0;
      for (let i = 0; i < month; i++) {
        const monthsInvested = month - i;
        futureValue +=
          monthlyAmount * Math.pow(1 + monthlyRate, monthsInvested);
      }

      const totalReturns = futureValue - totalInvested;

      returns.push({
        key: month.toString(),
        month: `Month ${month}`,
        invested: Math.round(totalInvested),
        returns: Math.round(totalReturns),
        totalValue: Math.round(futureValue),
        returnPercentage:
          ((totalReturns / totalInvested) * 100).toFixed(2) + "%",
      });
    }

    return returns;
  };

  // Generate SIP Step Up Schedule Data
  const generateSIPStepUpSchedule = (
    baseAmount,
    annualRate,
    tenureMonths,
    stepUpRate,
  ) => {
    const monthlyRate = annualRate / 12 / 100;
    const annualStepUp = stepUpRate / 100;
    const returns = [];
    let totalInvested = 0;

    for (let month = 1; month <= tenureMonths; month++) {
      const yearIndex = Math.floor((month - 1) / 12);
      // Apply step-up percentage for each completed year
      const monthlyInvestment =
        baseAmount * Math.pow(1 + annualStepUp, yearIndex);

      totalInvested += monthlyInvestment;

      // Calculate future value of all investments made so far
      let futureValue = 0;
      for (let i = 0; i < month; i++) {
        const monthsInvested = month - i;
        const investmentYearIndex = Math.floor(i / 12);
        const investmentAmount =
          baseAmount * Math.pow(1 + annualStepUp, investmentYearIndex);
        futureValue +=
          investmentAmount * Math.pow(1 + monthlyRate, monthsInvested);
      }

      const totalReturns = futureValue - totalInvested;

      returns.push({
        key: month.toString(),
        month: `Month ${month}`,
        invested: Math.round(totalInvested),
        returns: Math.round(totalReturns),
        totalValue: Math.round(futureValue),
        returnPercentage:
          ((totalReturns / totalInvested) * 100).toFixed(2) + "%",
      });
    }

    return returns;
  };

  // Generate SWP Schedule Data
  const generateSWPSchedule = (
    totalInvestment,
    monthlyWithdrawal,
    annualRate,
    tenureMonths,
  ) => {
    const monthlyRate = Math.pow(1 + annualRate / 100, 1 / 12) - 1;
    const schedule = [];
    let remainingValue = totalInvestment;
    let totalWithdrawn = 0;

    for (let month = 1; month <= tenureMonths; month++) {
      // Apply returns first
      remainingValue = remainingValue * (1 + monthlyRate);

      // Then withdraw
      const withdrawalAmount = Math.min(monthlyWithdrawal, remainingValue);
      remainingValue = remainingValue - withdrawalAmount;
      totalWithdrawn += withdrawalAmount;

      const totalReturns = remainingValue - (totalInvestment - totalWithdrawn);

      schedule.push({
        key: month.toString(),
        month: `Month ${month}`,
        totalInvestment: totalInvestment,
        withdrawn: Math.round(withdrawalAmount),
        totalWithdrawn: Math.round(totalWithdrawn),
        finalValue: Math.round(Math.max(0, remainingValue)),
        returns: Math.round(totalReturns),
      });

      // If investment is depleted, break
      if (remainingValue <= 0) {
        break;
      }
    }

    return schedule;
  };

  // Generate CAGR Schedule Data
  const generateCAGRSchedule = (
    initialInvestment,
    finalValue,
    annualRate,
    tenureYears,
  ) => {
    const months = tenureYears * 12;
    const monthlyRate = Math.pow(1 + annualRate / 100, 1 / 12) - 1;
    const schedule = [];

    let currentValue = initialInvestment;

    for (let month = 1; month <= months; month++) {
      const previousValue = currentValue;
      currentValue = currentValue * (1 + monthlyRate);
      const monthlyAppreciation = currentValue - previousValue;
      const totalAppreciationToDate = currentValue - initialInvestment;
      const appreciationPercentage =
        (totalAppreciationToDate / initialInvestment) * 100;

      schedule.push({
        key: month.toString(),
        month: `Month ${month}`,
        year: Math.ceil(month / 12),
        startValue: Math.round(previousValue),
        endValue: Math.round(currentValue),
        monthlyAppreciation: Math.round(monthlyAppreciation),
        totalAppreciation: Math.round(totalAppreciationToDate),
        appreciationPercentage: appreciationPercentage.toFixed(2) + "%",
      });
    }

    return schedule;
  };

  /** Slider → Input */
  const onSliderChange = (value) => {
    const rounded = Math.round(value / amountStep) * amountStep;
    setAmount(rounded);
    setText(formatINR(rounded));
  };

  /** Input → Slider */
  const onChangeText = (value) => {
    setText(value);

    if (value === "") {
      setAmountError(false);
      return;
    }

    const numeric = parseINR(value);

    if (!isNaN(numeric)) {
      if (numeric < minAmount) {
        setAmountError(true);
        setAmount(numeric);
      } else {
        setAmountError(false);
        if (numeric <= maxAmount) {
          setAmount(numeric);
          setText(formatINR(numeric));
        }
      }
    }
  };

  /** Fix invalid values on blur */
  const onBlur = () => {
    if (text === "") {
      setText(formatINR(minAmount));
      setAmount(minAmount);
      setAmountError(false);
      return;
    }

    let val = parseINR(text);

    if (isNaN(val) || val < minAmount) {
      setText(formatINR(minAmount));
      setAmount(minAmount);
      setAmountError(false);
    } else if (val > maxAmount) {
      setText(formatINR(maxAmount));
      setAmount(maxAmount);
      setAmountError(false);
    } else {
      setAmount(val);
      setText(formatINR(val));
      setAmountError(false);
    }
  };

  const toMonths = (tenure, tenureUnit) => {
    return tenureUnit === "months" ? tenure : tenure * 12;
  };

  /** Calculate EMI and interest based on loan type */
  const calculateEMI = () => {
    const isSIP =
      loanConfig.calculationMethod === "sip" ||
      loanConfig.calculationMethod === "sip-stepup";

    const isSWP = loanConfig.calculationMethod === "swp";
    const isCAGR = loanConfig.calculationMethod === "cagr";
    const isInflation = loanConfig.calculationMethod === "inflation";

    if (isInflation) {
      const inflationResult = calculateInflation(
        currentCost,
        inflationRate,
        tenure,
      );

      // Map inflation result to consistent structure
      return {
        emi: inflationResult.totalInflation, // Total depreciation amount
        totalInterest: inflationResult.inflationPercentage, // Depreciation percentage
        totalPayment: inflationResult.currentCost, // Current cost
        finalValue: inflationResult.futureValue, // Future depreciated value
        inflation: inflationResult.inflationPercentage, // Depreciation percentage
      };
    } else if (isCAGR) {
      const cagrResult = calculateCAGR(
        initialInvestment,
        finalInvestment,
        tenure,
      );

      // Map CAGR result to consistent structure
      return {
        emi: cagrResult.totalAppreciation, // Total appreciation
        totalInterest: cagrResult.totalReturns, // Total returns percentage
        totalPayment: cagrResult.initialInvestment, // Initial investment
        finalValue: cagrResult.finalValue, // Final value
        cagr: cagrResult.cagr, // CAGR percentage
      };
    } else if (isSWP) {
      const months = toMonths(tenure, tenureUnit);
      const swpResult = calculateSWP(amount, withdrawal, interestRate, months);

      // Map SWP result to consistent structure
      return {
        emi: swpResult.totalWithdrawn, // Total amount withdrawn
        totalInterest: swpResult.totalReturns, // Returns earned
        totalPayment: swpResult.totalInvestment, // Total investment
        finalValue: swpResult.finalValue, // Final remaining value
      };
    } else if (isSIP) {
      const months = toMonths(tenure, tenureUnit);
      let sipResult;

      if (loanConfig.calculationMethod === "sip-stepup") {
        sipResult = calculateSIPStepUp(
          amount,
          interestRate,
          months,
          stepUpRate,
        );
      } else {
        sipResult = calculateSIP(amount, interestRate, months);
      }

      // Map SIP result to consistent structure
      return {
        emi: sipResult.futureValue,
        totalInterest: sipResult.totalReturns,
        totalPayment: sipResult.totalInvested,
      };
    } else {
      const months = toMonths(tenure, tenureUnit);

      if (loanConfig.calculationMethod === "flat") {
        return calculateFlatRate(amount, interestRate, months);
      } else {
        return calculateReducingBalance(amount, interestRate, months);
      }
    }
  };

  const { emi, totalInterest, totalPayment } = calculateEMI();
  const finalValue = calculateEMI().finalValue || 0;
  const cagr = calculateEMI().cagr || 0;
  const inflation = calculateEMI().inflation || 0;

  const isSIP =
    loanConfig.calculationMethod === "sip" ||
    loanConfig.calculationMethod === "sip-stepup";

  const isSWP = loanConfig.calculationMethod === "swp";
  const isCAGR = loanConfig.calculationMethod === "cagr";
  const isInflation = loanConfig.calculationMethod === "inflation";

  const pieData = isCAGR
    ? [
        {
          value: totalPayment, // Initial Investment
          color: theme.dark ? "#FF5722" : "#FF8A65",
        },
        {
          value: finalValue, // Final Value
          color: theme.dark ? "#4CAF50" : "#81C784",
        },
      ]
    : isSWP
      ? [
          {
            value: totalPayment, // Total Investment
            color: theme.dark ? "#9C27B0" : "#BA68C8",
          },
          {
            value: emi, // Total Withdrawn
            color: theme.dark ? "#FF8C42" : "#FFB74D",
          },
          {
            value: finalValue, // Final Remaining Value
            color: theme.dark ? "#4CAF50" : "#81C784",
          },
        ]
      : [
          {
            value: isSIP ? totalPayment : amount, // For loans: principal, For SIP: invested
            color: isSIP
              ? theme.dark
                ? "#2E7CD6"
                : "#7BA7E7"
              : theme.dark
                ? "#5294E5"
                : "#A0C4E4",
          },
          {
            value: totalInterest, // For loans: interest, For SIP: returns
            color: theme.dark ? "#FF8C42" : tileColor,
          },
        ];

  const displayAmount = isCAGR
    ? totalPayment
    : isSWP
      ? totalPayment
      : isSIP
        ? totalPayment
        : amount;
  const displayInterest = totalInterest;
  const displayLabel = isCAGR
    ? "Total Value"
    : isSWP
      ? "Total Value"
      : isSIP
        ? "Total Value"
        : "Total Payment";
  const centerValue = isCAGR
    ? totalPayment + finalValue
    : isSWP
      ? totalPayment + emi + finalValue
      : displayAmount + displayInterest;

  const legendItems = isCAGR
    ? [
        {
          label: "Initial Investment",
          value: totalPayment,
          color: theme.dark ? "#FF5722" : "#FF8A65",
        },
        {
          label: "Final Value",
          value: finalValue,
          color: theme.dark ? "#4CAF50" : "#81C784",
        },
      ]
    : isSWP
      ? [
          {
            label: "Invested",
            value: totalPayment,
            color: theme.dark ? "#9C27B0" : "#BA68C8",
          },
          {
            label: "Withdrawn",
            value: emi,
            color: theme.dark ? "#FF8C42" : "#FFB74D",
          },
          {
            label: "Final Value",
            value: finalValue,
            color: theme.dark ? "#4CAF50" : "#81C784",
          },
        ]
      : [
          {
            label: isSIP ? "Invested" : "Principal",
            value: displayAmount,
            color: isSIP ? "#7BA7E7" : "#A0C4E4",
          },
          {
            label: isSIP ? "Returns" : "Interest",
            value: displayInterest,
            color: theme.dark ? "#FF8C42" : tileColor,
          },
        ];

  const emiLabel = isInflation
    ? `Inflation: ${inflation.toFixed(2)}%`
    : isCAGR
      ? `CAGR: ${cagr.toFixed(2)}%`
      : isSIP
        ? "Future Value"
        : "Monthly EMI";

  // Check if this is a loan prepayment calculator
  if (loanConfig.calculationMethod === "prepayment") {
    return <LoanPrepaymentCalculator tileColor={tileColor} />;
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Initial Investment Input - Only show for CAGR calculator */}
      {loanConfig.calculationMethod === "cagr" && initialConfig && (
        <>
          <View style={styles.inputRow}>
            <View style={styles.inputLeft}>
              <Text variant="titleMedium">
                {initialConfig?.label || "Initial Investment"}
              </Text>
            </View>
            <View style={styles.inputRight}>
              <TextInput
                mode="outlined"
                value={initialText}
                keyboardType="numeric"
                onChangeText={(value) => {
                  setInitialText(value);

                  if (value === "") {
                    setInitialError(false);
                    setInitialInvestment(0);
                    return;
                  }

                  const numeric = parseINR(value);

                  if (!isNaN(numeric)) {
                    if (numeric < (minInitial ?? 10000)) {
                      setInitialError(true);
                      setInitialInvestment(numeric);
                    } else {
                      setInitialError(false);
                      if (numeric <= (maxInitial ?? 10000000)) {
                        setInitialInvestment(numeric);
                        setInitialText(formatINR(numeric));
                      }
                    }
                  }
                }}
                onBlur={() => {
                  if (initialText === "") {
                    setInitialText(formatINR(minInitial ?? 10000));
                    setInitialInvestment(minInitial ?? 10000);
                    setInitialError(false);
                    return;
                  }

                  let val = parseINR(initialText);

                  if (isNaN(val) || val < (minInitial ?? 10000)) {
                    setInitialText(formatINR(minInitial ?? 10000));
                    setInitialInvestment(minInitial ?? 10000);
                    setInitialError(false);
                  } else if (val > (maxInitial ?? 10000000)) {
                    setInitialText(formatINR(maxInitial ?? 10000000));
                    setInitialInvestment(maxInitial ?? 10000000);
                    setInitialError(false);
                  } else {
                    setInitialInvestment(val);
                    setInitialText(formatINR(val));
                    setInitialError(false);
                  }
                }}
                left={<TextInput.Affix text="₹" />}
                style={[styles.input, initialError && styles.inputError]}
                error={initialError}
              />
            </View>
          </View>

          <Slider
            style={styles.fullSlider}
            minimumValue={minInitial ?? 10000}
            maximumValue={maxInitial ?? 10000000}
            value={initialInvestment}
            step={initialStep ?? 10000}
            minimumTrackTintColor={initialError ? "#ccc" : tileColor}
            maximumTrackTintColor="#ccc"
            thumbTintColor={initialError ? "#ccc" : tileColor}
            onValueChange={(value) => {
              const rounded =
                Math.round(value / (initialStep ?? 10000)) *
                (initialStep ?? 10000);
              setInitialInvestment(rounded);
              setInitialText(formatINR(rounded));
              setInitialError(false);
            }}
          />
        </>
      )}

      {/* Amount Input - Show for inflation calculator as current cost */}
      {(loanConfig.calculationMethod !== "cagr" ||
        loanConfig.calculationMethod === "inflation") && (
        <View style={styles.inputRow}>
          <View style={styles.inputLeft}>
            <Text variant="titleMedium">
              {loanConfig.calculationMethod === "inflation"
                ? "Current Cost"
                : amountConfig?.label || "Amount"}
            </Text>
          </View>
          <View style={styles.inputRight}>
            <TextInput
              mode="outlined"
              value={
                loanConfig.calculationMethod === "inflation"
                  ? currentText
                  : text
              }
              keyboardType="numeric"
              onChangeText={
                loanConfig.calculationMethod === "inflation"
                  ? (value) => {
                      setCurrentText(value);
                      const parsed = parseINR(value);
                      if (
                        !isNaN(parsed) &&
                        parsed >= minCurrent &&
                        parsed <= maxCurrent
                      ) {
                        setCurrentCost(parsed);
                        setCurrentError(false);
                      } else {
                        setCurrentError(true);
                      }
                    }
                  : onChangeText
              }
              onBlur={
                loanConfig.calculationMethod === "inflation"
                  ? () => {
                      const parsed = parseINR(currentText);
                      if (
                        !isNaN(parsed) &&
                        parsed >= minCurrent &&
                        parsed <= maxCurrent
                      ) {
                        setCurrentCost(parsed);
                        setCurrentText(formatINR(parsed));
                        setCurrentError(false);
                      } else {
                        setCurrentError(true);
                      }
                    }
                  : onBlur
              }
              left={<TextInput.Affix text="₹" />}
              style={[
                styles.input,
                (loanConfig.calculationMethod === "inflation"
                  ? currentError
                  : amountError) && styles.inputError,
              ]}
              error={
                loanConfig.calculationMethod === "inflation"
                  ? currentError
                  : amountError
              }
            />
          </View>
        </View>
      )}

      {/* Amount Slider - Show for inflation calculator as current cost */}
      {(loanConfig.calculationMethod !== "cagr" ||
        loanConfig.calculationMethod === "inflation") && (
        <Slider
          style={styles.fullSlider}
          minimumValue={
            loanConfig.calculationMethod === "inflation"
              ? minCurrent
              : minAmount
          }
          maximumValue={
            loanConfig.calculationMethod === "inflation"
              ? maxCurrent
              : maxAmount
          }
          value={
            loanConfig.calculationMethod === "inflation" ? currentCost : amount
          }
          step={
            loanConfig.calculationMethod === "inflation"
              ? currentStep
              : amountStep
          }
          minimumTrackTintColor={
            loanConfig.calculationMethod === "inflation"
              ? currentError
                ? "#ccc"
                : tileColor
              : amountError
                ? "#ccc"
                : tileColor
          }
          maximumTrackTintColor="#ccc"
          thumbTintColor={
            loanConfig.calculationMethod === "inflation"
              ? currentError
                ? "#ccc"
                : tileColor
              : amountError
                ? "#ccc"
                : tileColor
          }
          onValueChange={(value) => {
            if (loanConfig.calculationMethod === "inflation") {
              const rounded = Math.round(value / currentStep) * currentStep;
              setCurrentCost(rounded);
              setCurrentText(formatINR(rounded));
              setCurrentError(false);
            } else {
              const rounded = Math.round(value / amountStep) * amountStep;
              setAmount(rounded);
              setText(formatINR(rounded));
              setAmountError(false);
            }
          }}
        />
      )}

      {/* Interest Rate Input - Hide for CAGR and inflation calculators */}
      {loanConfig.calculationMethod !== "cagr" &&
        loanConfig.calculationMethod !== "inflation" && (
          <>
            <View style={styles.inputRow}>
              <View style={styles.inputLeft}>
                <Text variant="titleMedium">
                  {interestConfig?.label || "Interest Rate"}
                </Text>
              </View>
              <View style={styles.inputRight}>
                <TextInput
                  mode="outlined"
                  value={interestText}
                  keyboardType="numeric"
                  onChangeText={(value) => {
                    setInterestText(value);

                    if (value === "") {
                      setInterestError(false);
                      setInterestRate(0);
                      return;
                    }

                    // Allow decimal input while typing - only validate on blur or when complete
                    const num = parseFloat(value);
                    if (!isNaN(num)) {
                      // Enforce bounds during typing
                      if (num < minInterest) {
                        setInterestError(true);
                        setInterestRate(Math.max(num, minInterest));
                      } else if (num > maxInterest) {
                        setInterestError(true);
                        setInterestRate(Math.min(num, maxInterest));
                      } else {
                        setInterestError(false);
                        setInterestRate(num);
                      }
                    }
                  }}
                  onBlur={() => {
                    if (interestText === "") {
                      setInterestText(minInterest.toString());
                      setInterestRate(minInterest);
                      setInterestError(false);
                      return;
                    }

                    const num = parseFloat(interestText);
                    if (isNaN(num) || num < minInterest) {
                      setInterestText(minInterest.toString());
                      setInterestRate(minInterest);
                      setInterestError(false);
                    } else if (num > maxInterest) {
                      setInterestText(maxInterest.toString());
                      setInterestRate(maxInterest);
                      setInterestError(false);
                    } else {
                      const roundedNum = Math.round(num * 100) / 100;
                      setInterestText(roundedNum.toString());
                      setInterestRate(roundedNum);
                      setInterestError(false);
                    }
                  }}
                  style={[styles.input, interestError && styles.inputError]}
                  error={interestError}
                />
              </View>
            </View>

            <Slider
              style={styles.fullSlider}
              minimumValue={minInterest}
              maximumValue={maxInterest}
              value={interestRate}
              step={interestStep}
              minimumTrackTintColor={interestError ? "#ccc" : tileColor}
              maximumTrackTintColor="#ccc"
              thumbTintColor={interestError ? "#ccc" : tileColor}
              onValueChange={(value) => {
                const rounded = Math.round(value / interestStep) * interestStep;
                const roundedTo1Decimal = Math.round(rounded * 10) / 10; // Ensure 1 decimal precision
                setInterestRate(roundedTo1Decimal);
                setInterestText(roundedTo1Decimal.toString());
                setInterestError(false);
              }}
            />
          </>
        )}

      {/* Tenure Input - Hide for CAGR calculator, show for others */}
      {loanConfig.calculationMethod !== "cagr" && (
        <>
          <View style={styles.inputRow}>
            <View style={styles.inputLeft}>
              <Text variant="titleMedium">
                {tenureConfig?.label || "Time Period"}
              </Text>
            </View>
            <View style={styles.inputRight}>
              <TextInput
                mode="outlined"
                value={tenureText}
                keyboardType="numeric"
                onChangeText={(value) => {
                  setTenureText(value);
                  if (value === "") {
                    setTenureError(false);
                    setTenure(0);
                    return;
                  }
                  const num = parseFloat(value);
                  if (!isNaN(num)) {
                    const roundedNum =
                      tenureUnit === "years"
                        ? Math.round(num)
                        : Math.round(num); // Whole years for Reduced
                    if (roundedNum < minTenure) {
                      setTenureError(true);
                      setTenure(roundedNum);
                    } else {
                      setTenureError(false);
                      if (roundedNum <= maxTenure) {
                        setTenure(roundedNum);
                      }
                    }
                  }
                }}
                style={[styles.input, tenureError && styles.inputError]}
                error={tenureError}
                right={
                  <TextInput.Affix text={tenureUnit === "months" ? "M" : "Y"} />
                }
              />
            </View>
          </View>

          <Slider
            style={styles.fullSlider}
            minimumValue={minTenure}
            maximumValue={maxTenure}
            value={tenure}
            step={tenureStep}
            minimumTrackTintColor={tenureError ? "#ccc" : tileColor}
            maximumTrackTintColor="#ccc"
            thumbTintColor={tenureError ? "#ccc" : tileColor}
            onValueChange={(value) => {
              const rounded = Math.round(value / tenureStep) * tenureStep;
              setTenure(rounded);
              setTenureText(rounded.toString());
              setTenureError(false);
            }}
          />
        </>
      )}

      {/* Inflation Rate Input - Only show for inflation calculator */}
      {loanConfig.calculationMethod === "inflation" && inflationConfig && (
        <>
          <View style={styles.inputRow}>
            <View style={styles.inputLeft}>
              <Text variant="titleMedium">
                {inflationConfig?.label || "Inflation Rate"}
              </Text>
            </View>
            <View style={styles.inputRight}>
              <TextInput
                mode="outlined"
                value={inflationText}
                keyboardType="numeric"
                onChangeText={(value) => {
                  setInflationText(value);

                  if (value === "") {
                    setInflationError(false);
                    setInflationRate(0);
                    return;
                  }

                  const numeric = parseFloat(value);

                  if (!isNaN(numeric)) {
                    if (numeric < (minInflation ?? 1)) {
                      setInflationError(true);
                      setInflationRate(numeric);
                    } else {
                      setInflationError(false);
                      if (numeric <= (maxInflation ?? 20)) {
                        setInflationRate(numeric);
                        setInflationText(numeric.toString());
                      }
                    }
                  }
                }}
                onBlur={() => {
                  if (inflationText === "") {
                    setInflationText((minInflation ?? 5).toString());
                    setInflationRate(minInflation ?? 5);
                    setInflationError(false);
                    return;
                  }

                  let val = parseFloat(inflationText);

                  if (isNaN(val) || val < (minInflation ?? 1)) {
                    setInflationText((minInflation ?? 5).toString());
                    setInflationRate(minInflation ?? 5);
                    setInflationError(false);
                  } else if (val > (maxInflation ?? 20)) {
                    setInflationText((maxInflation ?? 20).toString());
                    setInflationRate(maxInflation ?? 20);
                    setInflationError(false);
                  } else {
                    setInflationRate(val);
                    setInflationText(val.toString());
                    setInflationError(false);
                  }
                }}
                style={[styles.input, inflationError && styles.inputError]}
                error={inflationError}
              />
            </View>
          </View>

          <Slider
            style={styles.fullSlider}
            minimumValue={minInflation ?? 1}
            maximumValue={maxInflation ?? 20}
            value={inflationRate}
            step={inflationStep ?? 0.5}
            minimumTrackTintColor={inflationError ? "#ccc" : tileColor}
            maximumTrackTintColor="#ccc"
            thumbTintColor={inflationError ? "#ccc" : tileColor}
            onValueChange={(value) => {
              const rounded =
                Math.round(value / (inflationStep ?? 0.5)) *
                (inflationStep ?? 0.5);
              setInflationRate(rounded);
              setInflationText(rounded.toString());
              setInflationError(false);
            }}
          />
        </>
      )}

      {/* Tenure Input - Show for CAGR calculator */}
      {loanConfig.calculationMethod === "cagr" && (
        <>
          <View style={styles.inputRow}>
            <View style={styles.inputLeft}>
              <Text variant="titleMedium">
                {tenureConfig?.label || "Time Period"}
              </Text>
            </View>
            <View style={styles.inputRight}>
              <TextInput
                mode="outlined"
                value={tenureText}
                keyboardType="numeric"
                onChangeText={(value) => {
                  setTenureText(value);
                  if (value === "") {
                    setTenureError(false);
                    setTenure(0);
                    return;
                  }
                  const num = parseFloat(value);
                  if (!isNaN(num)) {
                    const roundedNum =
                      tenureUnit === "years"
                        ? Math.round(num)
                        : Math.round(num); // Whole years for Reduced
                    if (roundedNum < minTenure) {
                      setTenureError(true);
                      setTenure(roundedNum);
                    } else {
                      setTenureError(false);
                      if (roundedNum <= maxTenure) {
                        setTenure(roundedNum);
                      }
                    }
                  }
                }}
                style={[styles.input, tenureError && styles.inputError]}
                error={tenureError}
                right={
                  <TextInput.Affix text={tenureUnit === "months" ? "M" : "Y"} />
                }
              />
            </View>
          </View>

          <Slider
            style={styles.fullSlider}
            minimumValue={minTenure}
            maximumValue={maxTenure}
            value={tenure}
            step={tenureStep}
            minimumTrackTintColor={tenureError ? "#ccc" : tileColor}
            maximumTrackTintColor="#ccc"
            thumbTintColor={tenureError ? "#ccc" : tileColor}
            onValueChange={(value) => {
              const rounded = Math.round(value / tenureStep) * tenureStep;
              setTenure(rounded);
              setTenureText(rounded.toString());
              setTenureError(false);
            }}
          />
        </>
      )}

      {/* Final Value Input - Only show for CAGR calculator */}
      {loanConfig.calculationMethod === "cagr" && finalConfig && (
        <>
          <View style={styles.inputRow}>
            <View style={styles.inputLeft}>
              <Text variant="titleMedium">
                {finalConfig?.label || "Final Value"}
              </Text>
            </View>
            <View style={styles.inputRight}>
              <TextInput
                mode="outlined"
                value={finalText}
                keyboardType="numeric"
                onChangeText={(value) => {
                  setFinalText(value);

                  if (value === "") {
                    setFinalError(false);
                    setFinalInvestment(0);
                    return;
                  }

                  const numeric = parseINR(value);

                  if (!isNaN(numeric)) {
                    if (numeric < (minFinal ?? 10000)) {
                      setFinalError(true);
                      setFinalInvestment(numeric);
                    } else {
                      setFinalError(false);
                      if (numeric <= (maxFinal ?? 50000000)) {
                        setFinalInvestment(numeric);
                        setFinalText(formatINR(numeric));
                      }
                    }
                  }
                }}
                onBlur={() => {
                  if (finalText === "") {
                    setFinalText(formatINR(minFinal ?? 10000));
                    setFinalInvestment(minFinal ?? 10000);
                    setFinalError(false);
                    return;
                  }

                  let val = parseINR(finalText);

                  if (isNaN(val) || val < (minFinal ?? 10000)) {
                    setFinalText(formatINR(minFinal ?? 10000));
                    setFinalInvestment(minFinal ?? 10000);
                    setFinalError(false);
                  } else if (val > (maxFinal ?? 50000000)) {
                    setFinalText(formatINR(maxFinal ?? 50000000));
                    setFinalInvestment(maxFinal ?? 50000000);
                    setFinalError(false);
                  } else {
                    setFinalInvestment(val);
                    setFinalText(formatINR(val));
                    setFinalError(false);
                  }
                }}
                left={<TextInput.Affix text="₹" />}
                style={[styles.input, finalError && styles.inputError]}
                error={finalError}
              />
            </View>
          </View>

          <Slider
            style={styles.fullSlider}
            minimumValue={minFinal ?? 10000}
            maximumValue={maxFinal ?? 50000000}
            value={finalInvestment}
            step={finalStep ?? 10000}
            minimumTrackTintColor={finalError ? "#ccc" : tileColor}
            maximumTrackTintColor="#ccc"
            thumbTintColor={finalError ? "#ccc" : tileColor}
            onValueChange={(value) => {
              const rounded =
                Math.round(value / (finalStep ?? 10000)) * (finalStep ?? 10000);
              setFinalInvestment(rounded);
              setFinalText(formatINR(rounded));
              setFinalError(false);
            }}
          />
        </>
      )}

      {/* Withdrawal Slider - Only show for SWP calculator */}
      {loanConfig.calculationMethod === "swp" && withdrawalConfig && (
        <>
          <View style={styles.inputRow}>
            <View style={styles.inputLeft}>
              <Text variant="titleMedium">
                {withdrawalConfig?.label || "Monthly Withdrawal"}
              </Text>
            </View>
            <View style={styles.inputRight}>
              <TextInput
                mode="outlined"
                value={withdrawalText}
                keyboardType="numeric"
                onChangeText={(value) => {
                  setWithdrawalText(value);

                  if (value === "") {
                    setWithdrawalError(false);
                    setWithdrawal(0);
                    return;
                  }

                  const numeric = parseINR(value);

                  if (!isNaN(numeric)) {
                    if (numeric < (minWithdrawal ?? 1000)) {
                      setWithdrawalError(true);
                      setWithdrawal(numeric);
                    } else {
                      setWithdrawalError(false);
                      if (numeric <= (maxWithdrawal ?? 100000)) {
                        setWithdrawal(numeric);
                        setWithdrawalText(formatINR(numeric));
                      }
                    }
                  }
                }}
                onBlur={() => {
                  if (withdrawalText === "") {
                    setWithdrawalText(formatINR(minWithdrawal ?? 1000));
                    setWithdrawal(minWithdrawal ?? 1000);
                    setWithdrawalError(false);
                    return;
                  }

                  let val = parseINR(withdrawalText);

                  if (isNaN(val) || val < (minWithdrawal ?? 1000)) {
                    setWithdrawalText(formatINR(minWithdrawal ?? 1000));
                    setWithdrawal(minWithdrawal ?? 1000);
                    setWithdrawalError(false);
                  } else if (val > (maxWithdrawal ?? 100000)) {
                    setWithdrawalText(formatINR(maxWithdrawal ?? 100000));
                    setWithdrawal(maxWithdrawal ?? 100000);
                    setWithdrawalError(false);
                  } else {
                    setWithdrawal(val);
                    setWithdrawalText(formatINR(val));
                    setWithdrawalError(false);
                  }
                }}
                left={<TextInput.Affix text="₹" />}
                style={[styles.input, withdrawalError && styles.inputError]}
                error={withdrawalError}
              />
            </View>
          </View>

          <Slider
            style={styles.fullSlider}
            minimumValue={minWithdrawal ?? 1000}
            maximumValue={maxWithdrawal ?? 100000}
            value={withdrawal}
            step={withdrawalStep ?? 1000}
            minimumTrackTintColor={withdrawalError ? "#ccc" : tileColor}
            maximumTrackTintColor="#ccc"
            thumbTintColor={withdrawalError ? "#ccc" : tileColor}
            onValueChange={(value) => {
              const rounded =
                Math.round(value / (withdrawalStep ?? 1000)) *
                (withdrawalStep ?? 1000);
              setWithdrawal(rounded);
              setWithdrawalText(formatINR(rounded));
              setWithdrawalError(false);
            }}
          />
        </>
      )}

      {/* Step Up Slider - Only show for SIP Step Up calculator */}
      {loanConfig.calculationMethod === "sip-stepup" && (
        <>
          <View style={styles.inputRow}>
            <View style={styles.inputLeft}>
              <Text variant="titleMedium">{loanConfig.stepUp.label}</Text>
            </View>
            <View style={styles.inputRight}>
              <TextInput
                mode="outlined"
                value={stepUpText}
                keyboardType="numeric"
                onChangeText={(value) => {
                  setStepUpText(value);

                  if (value === "") {
                    setStepUpError(false);
                    setStepUpRate(0);
                    return;
                  }

                  const num = parseFloat(value);
                  if (!isNaN(num)) {
                    const roundedNum = Math.round(num); // Whole numbers for step-up
                    setStepUpText(roundedNum.toString());
                    if (roundedNum < (loanConfig.stepUp?.min || 0)) {
                      setStepUpError(true);
                      setStepUpRate(roundedNum);
                    } else {
                      setStepUpError(false);
                      if (roundedNum <= (loanConfig.stepUp?.max || 20)) {
                        setStepUpRate(roundedNum);
                      }
                    }
                  }
                }}
                style={[styles.input, stepUpError && styles.inputError]}
                error={stepUpError}
                right={<TextInput.Affix text="%" />}
              />
            </View>
          </View>

          <Slider
            style={styles.fullSlider}
            minimumValue={loanConfig.stepUp?.min || 0}
            maximumValue={loanConfig.stepUp?.max || 20}
            value={stepUpRate}
            step={loanConfig.stepUp?.step || 1}
            minimumTrackTintColor={stepUpError ? "#ccc" : tileColor}
            maximumTrackTintColor="#ccc"
            thumbTintColor={stepUpError ? "#ccc" : tileColor}
            onValueChange={(value) => {
              const rounded =
                Math.round(value / (loanConfig.stepUp?.step || 1)) *
                (loanConfig.stepUp?.step || 1);
              setStepUpRate(rounded);
              setStepUpText(rounded.toString());
              setStepUpError(false);
            }}
          />
        </>
      )}

      {/* Inflation Display - Show above donut chart for inflation calculator */}
      {isInflation && (
        <View style={styles.cagrDisplay}>
          <Text
            variant="headlineMedium"
            style={{
              color: theme.colors.onSurfaceVariant,
              textAlign: "center",
            }}
          >
            Future Value is{" "}
            <Text
              variant="headlineMedium"
              style={{ color: "#F44336", fontWeight: "bold" }}
            >
              ₹{formatINR(Math.round(finalValue))}
            </Text>
          </Text>
        </View>
      )}

      {/* CAGR Display - Show above donut chart for CAGR calculator */}
      {isCAGR && (
        <View style={styles.cagrDisplay}>
          <Text
            variant="headlineMedium"
            style={{
              color: theme.colors.onSurfaceVariant,
              textAlign: "center",
            }}
          >
            CAGR is{" "}
            <Text
              variant="headlineMedium"
              style={{ color: "#4CAF50", fontWeight: "bold" }}
            >
              {cagr.toFixed(2)}%
            </Text>
          </Text>
        </View>
      )}

      {/* Donut Chart - Hide for CAGR and inflation calculators */}
      {!isCAGR && !isInflation && (
        <ChartWidget
          chartType="donut"
          data={pieData}
          radius={120}
          innerRadius={60}
          centerLabel={displayLabel}
          centerValue={centerValue}
          displayInterest={displayInterest}
          legendItems={legendItems}
          subtitle={`${loanConfig.name} Method`}
          emiLabel={!isSIP && !isSWP && !isCAGR ? emiLabel : null}
          emiValue={!isSIP && !isSWP && !isCAGR ? emi : null}
          showEmiInline={!isSIP && !isSWP && !isCAGR}
          colors={{ primary: tileColor }}
        />
      )}

      {/* EMI Schedule Table - Show for all calculation types for debugging */}
      <DataTableComponent
        data={
          isInflation
            ? generateInflationSchedule(currentCost, inflationRate, tenure)
            : isCAGR
              ? generateCAGRSchedule(
                  initialInvestment,
                  finalInvestment,
                  cagr,
                  tenure,
                )
              : isSWP
                ? generateSWPSchedule(
                    amount,
                    withdrawal,
                    interestRate,
                    toMonths(tenure, tenureUnit),
                  )
                : isSIP
                  ? loanConfig.calculationMethod === "sip-stepup"
                    ? generateSIPStepUpSchedule(
                        amount,
                        interestRate,
                        toMonths(tenure, tenureUnit),
                        stepUpRate,
                      )
                    : generateSIPReturns(
                        amount,
                        interestRate,
                        toMonths(tenure, tenureUnit),
                      )
                  : generateEMISchedule(
                      amount,
                      interestRate,
                      toMonths(tenure, tenureUnit),
                    )
        }
        formatINR={formatINR}
        columns={
          isInflation
            ? [
                {
                  key: "month",
                  title: "Month",
                  dataIndex: "month",
                  width: 80,
                },
                {
                  key: "year",
                  title: "Year",
                  dataIndex: "year",
                  width: 60,
                },
                {
                  key: "startValue",
                  title: "Start Value",
                  dataIndex: "startValue",
                  render: (value) => `₹${formatINR(value)}`,
                  width: 100,
                },
                {
                  key: "endValue",
                  title: "Depreciation",
                  dataIndex: "endValue",
                  render: (value) => `₹${formatINR(value)}`,
                  width: 120,
                },
              ]
            : isCAGR
              ? [
                  {
                    key: "month",
                    title: "Month",
                    dataIndex: "month",
                    width: 80,
                  },
                  {
                    key: "year",
                    title: "Year",
                    dataIndex: "year",
                    width: 60,
                  },
                  {
                    key: "startValue",
                    title: "Start Value",
                    dataIndex: "startValue",
                    render: (value) => `₹${formatINR(value)}`,
                    width: 100,
                  },
                  {
                    key: "endValue",
                    title: "End Value",
                    dataIndex: "endValue",
                    render: (value) => `₹${formatINR(value)}`,
                    width: 100,
                  },
                  {
                    key: "totalAppreciation",
                    title: "Total Appreciation",
                    dataIndex: "totalAppreciation",
                    render: (value) => `₹${formatINR(value)}`,
                    width: 120,
                  },
                ]
              : isSIP
                ? [
                    {
                      key: "month",
                      title: "Month",
                      dataIndex: "month",
                      width: 80,
                    },
                    {
                      key: "invested",
                      title: "Invested",
                      dataIndex: "invested",
                      render: (value) => `₹${formatINR(value)}`,
                      width: 100,
                    },
                    {
                      key: "returns",
                      title: "Returns",
                      dataIndex: "returns",
                      render: (value) => `₹${formatINR(value)}`,
                      width: 100,
                    },
                    {
                      key: "totalValue",
                      title: "Total Value",
                      dataIndex: "totalValue",
                      render: (value) => `₹${formatINR(value)}`,
                      width: 100,
                    },
                  ]
                : isSWP
                  ? [
                      {
                        key: "month",
                        title: "Month",
                        dataIndex: "month",
                        width: 80,
                      },
                      {
                        key: "totalInvestment",
                        title: "Total Investment",
                        dataIndex: "totalInvestment",
                        render: (value) => `₹${formatINR(value)}`,
                        width: 120,
                      },
                      {
                        key: "withdrawn",
                        title: "Withdrawn",
                        dataIndex: "withdrawn",
                        render: (value) => `₹${formatINR(value)}`,
                        width: 100,
                      },
                      {
                        key: "totalWithdrawn",
                        title: "Total Withdrawn",
                        dataIndex: "totalWithdrawn",
                        render: (value) => `₹${formatINR(value)}`,
                        width: 120,
                      },
                      {
                        key: "returns",
                        title: "Returns",
                        dataIndex: "returns",
                        render: (value) => `₹${formatINR(value)}`,
                        width: 100,
                      },
                      {
                        key: "finalValue",
                        title: "Final Value",
                        dataIndex: "finalValue",
                        render: (value) => `₹${formatINR(value)}`,
                        width: 100,
                      },
                    ]
                  : [
                      {
                        key: "month",
                        title: "Month",
                        dataIndex: "month",
                        width: 80,
                      },
                      {
                        key: "emi",
                        title: "EMI",
                        dataIndex: "emi",
                        render: (value) => `₹${formatINR(value)}`,
                        width: 100,
                      },
                      {
                        key: "principal",
                        title: "Principal",
                        dataIndex: "principal",
                        render: (value) => `₹${formatINR(value)}`,
                        width: 100,
                      },
                      {
                        key: "interest",
                        title: "Interest",
                        dataIndex: "interest",
                        render: (value) => `₹${formatINR(value)}`,
                        width: 100,
                      },
                      {
                        key: "balance",
                        title: "Balance",
                        dataIndex: "balance",
                        render: (value) => `₹${formatINR(value)}`,
                        width: 100,
                      },
                    ]
        }
        pagination={
          isInflation
            ? generateInflationSchedule(currentCost, inflationRate, tenure)
                .length > 12
            : isCAGR
              ? generateCAGRSchedule(
                  initialInvestment,
                  finalInvestment,
                  cagr,
                  tenure,
                ).length > 12
              : isSWP
                ? generateSWPSchedule(
                    amount,
                    withdrawal,
                    interestRate,
                    toMonths(tenure, tenureUnit),
                  ).length > 12
                : isSIP
                  ? loanConfig.calculationMethod === "sip-stepup"
                    ? generateSIPStepUpSchedule(
                        amount,
                        interestRate,
                        toMonths(tenure, tenureUnit),
                        stepUpRate,
                      ).length > 12
                    : generateSIPReturns(
                        amount,
                        interestRate,
                        toMonths(tenure, tenureUnit),
                      ).length > 12
                  : generateEMISchedule(
                      amount,
                      interestRate,
                      toMonths(tenure, tenureUnit),
                    ).length > 12
        }
        numberOfItemsPerPage={12}
        searchable={false}
        searchPlaceholder={
          isInflation
            ? "Search inflation schedule..."
            : isCAGR
              ? "Search CAGR schedule..."
              : isSWP
                ? "Search SWP schedule..."
                : isSIP
                  ? "Search SIP schedule..."
                  : "Search EMI schedule..."
        }
        horizontalScroll={true}
        cellTextStyle={{ fontSize: 12 }}
        headerTextStyle={{ fontSize: 12 }}
        style={{ marginTop: 20 }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  input: {
    flex: 1,
    minWidth: 120,
  },
  label: {
    minWidth: 140,
    marginRight: 16,
  },
  inputError: {
    borderColor: "red",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  inputLeft: {
    flex: 1,
    justifyContent: "center",
    paddingRight: 16,
  },
  inputRight: {
    flex: 1,
  },
  fullSlider: {
    width: "100%",
    height: 40,
    marginBottom: 16,
  },
  sliderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  slider: {
    flex: 1,
    height: 40,
    marginLeft: 16,
  },
  labels: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  chartContainer: {
    marginTop: 20,
  },
  cagrDisplay: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    paddingVertical: 12,
  },
});
