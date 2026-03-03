import Slider from "@react-native-community/slider";
import { useRoute } from "@react-navigation/native";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Text, TextInput, useTheme } from "react-native-paper";
import { getLoanConfig } from "../data/constants";
import { calculateFlatRate } from "../utils/flatRate";
import { calculateReducingBalance } from "../utils/reducedBalance";
import { calculateSIP } from "../utils/sip";
import { calculateSIPStepUp } from "../utils/sipStepUp";
import { calculateSWP } from "../utils/swp";
import ChartWidget from "../widgets/chart/ChartWidget";
import DataTableComponent from "../widgets/grid/DataTable";

const formatINR = (num) => num.toLocaleString("en-IN");

const parseINR = (text) => Number(text.replace(/,/g, ""));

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
  } = loanConfig;
  const { min: minAmount, max: maxAmount, step: amountStep } = amountConfig;
  const {
    min: minInterest,
    max: maxInterest,
    step: interestStep,
  } = interestConfig;
  const {
    min: minTenure,
    max: maxTenure,
    step: tenureStep,
    unit: tenureUnit,
  } = tenureConfig;
  const { min: minWithdrawal, max: maxWithdrawal, step: withdrawalStep } = withdrawalConfig || {};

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
  const [withdrawal, setWithdrawal] = useState(minWithdrawal || 1000);
  const [withdrawalText, setWithdrawalText] = useState(formatINR(minWithdrawal || 1000));
  const [amountError, setAmountError] = useState(false);
  const [interestError, setInterestError] = useState(false);
  const [tenureError, setTenureError] = useState(false);
  const [stepUpError, setStepUpError] = useState(false);
  const [withdrawalError, setWithdrawalError] = useState(false);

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

  // Generate SWP Schedule Data
  const generateSWPSchedule = (totalInvestment, monthlyWithdrawal, annualRate, tenureMonths) => {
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

    if (isSWP) {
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

  const isSIP =
    loanConfig.calculationMethod === "sip" ||
    loanConfig.calculationMethod === "sip-stepup";

  const isSWP = loanConfig.calculationMethod === "swp";

  const pieData = isSWP ? [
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
  ] : [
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

  const displayAmount = isSWP ? totalPayment : (isSIP ? totalPayment : amount);
  const displayInterest = totalInterest;
  const displayLabel = isSWP ? "Total Value" : (isSIP ? "Total Value" : "Total Payment");
  const centerValue = isSWP ? totalPayment + emi + finalValue : displayAmount + displayInterest;

  const legendItems = isSWP ? [
    {
      label: "Invested",
      value: totalPayment,
      color: theme.dark ? "#9C27B0" : "#BA68C8"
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
  ] : [
    {
      label: isSIP ? "Invested" : "Principal",
      value: displayAmount,
      color: isSIP ? "#7BA7E7" : "#A0C4E4"
    },
    {
      label: isSIP ? "Returns" : "Interest",
      value: displayInterest,
      color: theme.dark ? "#FF8C42" : tileColor,
    },
  ];

  const emiLabel = isSIP ? "Future Value" : "Monthly EMI";

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.inputRow}>
        <View style={styles.inputLeft}>
          <Text variant="titleMedium">{amountConfig.label}</Text>
        </View>
        <View style={styles.inputRight}>
          <TextInput
            mode="outlined"
            value={text}
            keyboardType="numeric"
            onChangeText={onChangeText}
            onBlur={onBlur}
            left={<TextInput.Affix text="₹" />}
            style={[styles.input, amountError && styles.inputError]}
            error={amountError}
          />
        </View>
      </View>

      <Slider
        style={styles.fullSlider}
        minimumValue={minAmount}
        maximumValue={maxAmount}
        value={amount}
        step={amountStep}
        minimumTrackTintColor={amountError ? "#ccc" : tileColor}
        maximumTrackTintColor="#ccc"
        thumbTintColor={amountError ? "#ccc" : tileColor}
        onValueChange={(value) => {
          const rounded = Math.round(value / amountStep) * amountStep;
          setAmount(rounded);
          setText(formatINR(rounded));
          setAmountError(false);
        }}
      />

      <View style={styles.inputRow}>
        <View style={styles.inputLeft}>
          <Text variant="titleMedium">{interestConfig.label}</Text>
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
                const roundedNum = Math.round(num * 10) / 10; // 1 decimal precision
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

      <View style={styles.inputRow}>
        <View style={styles.inputLeft}>
          <Text variant="titleMedium">{tenureConfig.label}</Text>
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
                  tenureUnit === "years" ? Math.round(num) : Math.round(num); // Whole years for Reduced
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

      {/* Withdrawal Slider - Only show for SWP calculator */}
      {loanConfig.calculationMethod === "swp" && withdrawalConfig && (
        <>
          <View style={styles.inputRow}>
            <View style={styles.inputLeft}>
              <Text variant="titleMedium">{withdrawalConfig.label}</Text>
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
                    if (numeric < minWithdrawal) {
                      setWithdrawalError(true);
                      setWithdrawal(numeric);
                    } else {
                      setWithdrawalError(false);
                      if (numeric <= maxWithdrawal) {
                        setWithdrawal(numeric);
                        setWithdrawalText(formatINR(numeric));
                      }
                    }
                  }
                }}
                onBlur={() => {
                  if (withdrawalText === "") {
                    setWithdrawalText(formatINR(minWithdrawal));
                    setWithdrawal(minWithdrawal);
                    setWithdrawalError(false);
                    return;
                  }

                  let val = parseINR(withdrawalText);

                  if (isNaN(val) || val < minWithdrawal) {
                    setWithdrawalText(formatINR(minWithdrawal));
                    setWithdrawal(minWithdrawal);
                    setWithdrawalError(false);
                  } else if (val > maxWithdrawal) {
                    setWithdrawalText(formatINR(maxWithdrawal));
                    setWithdrawal(maxWithdrawal);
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
            minimumValue={minWithdrawal}
            maximumValue={maxWithdrawal}
            value={withdrawal}
            step={withdrawalStep}
            minimumTrackTintColor={withdrawalError ? "#ccc" : tileColor}
            maximumTrackTintColor="#ccc"
            thumbTintColor={withdrawalError ? "#ccc" : tileColor}
            onValueChange={(value) => {
              const rounded = Math.round(value / withdrawalStep) * withdrawalStep;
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
        emiLabel={!isSIP && !isSWP ? emiLabel : null}
        emiValue={!isSIP && !isSWP ? emi : null}
        showEmiInline={!isSIP && !isSWP}
        colors={{ primary: tileColor }}
      />

      {/* EMI Schedule Table - Show for all calculation types for debugging */}
      <DataTableComponent
        data={
          isSWP
            ? generateSWPSchedule(
                amount,
                withdrawal,
                interestRate,
                toMonths(tenure, tenureUnit)
              )
            : isSIP
            ? generateSIPReturns(
                amount,
                interestRate,
                toMonths(tenure, tenureUnit)
              )
            : generateEMISchedule(
                amount,
                interestRate,
                toMonths(tenure, tenureUnit)
              )
        }
        columns={
          isSWP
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
                  key: "finalValue",
                  title: "Final Value",
                  dataIndex: "finalValue",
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
                }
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
          isSWP
            ? generateSWPSchedule(
                amount,
                withdrawal,
                interestRate,
                toMonths(tenure, tenureUnit),
              ).length > 12
            : isSIP
            ? generateSIPReturns(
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
          isSWP ? "Search SWP schedule..." : (isSIP ? "Search SIP schedule..." : "Search EMI schedule...")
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
});
