import Slider from "@react-native-community/slider";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { RadioButton, TextInput, useTheme } from "react-native-paper";
import { Dropdown } from "react-native-paper-dropdown";
import { formatINR, parseINR } from "../../utils/common";
import { calculateLoanPrepayment } from "../../utils/loanPrepayment";
import DataTableComponent from "../grid/DataTable";

const LoanPrepaymentCalculator = ({ tileColor }) => {
  const theme = useTheme();

  // Form states
  const [principal, setPrincipal] = useState(500000);
  const [principalText, setPrincipalText] = useState(formatINR(500000));
  const [interestRate, setInterestRate] = useState(5);
  const [interestText, setInterestText] = useState("5");
  const [tenure, setTenure] = useState(12);
  const [tenureText, setTenureText] = useState("12");
  const [prepaymentAmount, setPrepaymentAmount] = useState(0);
  const [prepaymentText, setPrepaymentText] = useState("0");
  const [prepaymentType, setPrepaymentType] = useState("lumpsum");
  const [prepaymentPenalty, setPrepaymentPenalty] = useState(0);
  const [prepaymentPenaltyText, setPrepaymentPenaltyText] = useState("0");
  const [refinanceCharge, setRefinanceCharge] = useState(0);
  const [refinanceChargeText, setRefinanceChargeText] = useState("0");

  // Radio button states
  const [prepaymentPenaltyMode, setPrepaymentPenaltyMode] = useState("amount");
  const [refinanceChargeMode, setRefinanceChargeMode] = useState("amount");

  // Menu states
  const [menuVisible, setMenuVisible] = useState(false);

  // Error states
  const [principalError, setPrincipalError] = useState(false);
  const [interestError, setInterestError] = useState(false);
  const [tenureError, setTenureError] = useState(false);
  const [prepaymentError, setPrepaymentError] = useState(false);
  const [prepaymentPenaltyError, setPrepaymentPenaltyError] = useState(false);
  const [refinanceChargeError, setRefinanceChargeError] = useState(false);

  // Prepayment type options
  const prepaymentOptions = [
    { label: "Lumpsum", value: "lumpsum" },
    { label: "Yearly", value: "yearly" },
    { label: "Quarterly", value: "quarterly" },
    { label: "Monthly", value: "monthly" },
  ];

  // Calculate prepayment schedule
  const result = useMemo(
    () =>
      calculateLoanPrepayment(
        principal,
        interestRate,
        tenure,
        prepaymentAmount,
        prepaymentType,
        prepaymentPenalty,
        prepaymentPenaltyMode,
        refinanceCharge,
        refinanceChargeMode,
      ),
    [
      principal,
      interestRate,
      tenure,
      prepaymentAmount,
      prepaymentType,
      prepaymentPenalty,
      prepaymentPenaltyMode,
      refinanceCharge,
      refinanceChargeMode,
    ],
  );

  // Determine affix text to avoid conditional expressions in JSX
  const prepaymentPenaltyAffix = useMemo(
    () => (prepaymentPenaltyMode === "percent" ? "%" : "₹"),
    [prepaymentPenaltyMode],
  );
  const refinanceChargeAffix = useMemo(
    () => (refinanceChargeMode === "percent" ? "%" : "₹"),
    [refinanceChargeMode],
  );

  // Memoize theme-dependent styles to prevent recalculation on every render
  const themeStyles = useMemo(
    () => ({
      textColor: theme.dark ? "#FFFFFF" : theme.colors.onBackground,
      resultsBackground: theme.dark ? "#2C2C2C" : "#f5f5f5",
      errorTextColor: theme.dark ? "#FF5722" : "#FF5722",
      successTextColor: theme.dark ? "#4CAF50" : "#4CAF50",
      infoTextColor: theme.dark ? "#2196F3" : "#2196F3",
      warningTextColor: theme.dark ? "#FF9800" : "#FF9800",
    }),
    [theme.dark, theme.colors.onBackground],
  );

  // Input handlers
  const handlePrincipalChange = (value) => {
    setPrincipalText(value);
    const numeric = parseINR(value);
    if (!isNaN(numeric)) {
      if (numeric < 500000) {
        setPrincipalError(true);
        setPrincipal(numeric);
      } else if (numeric <= 10000000) {
        setPrincipalError(false);
        setPrincipal(numeric);
        setPrincipalText(formatINR(numeric));
      } else {
        setPrincipalError(true);
      }
    }
  };

  const handlePrincipalBlur = () => {
    let val = parseINR(principalText);
    if (isNaN(val) || val < 500000) {
      setPrincipalText(formatINR(500000));
      setPrincipal(500000);
      setPrincipalError(false);
    } else if (val > 10000000) {
      setPrincipalText(formatINR(10000000));
      setPrincipal(10000000);
      setPrincipalError(false);
    } else {
      setPrincipal(val);
      setPrincipalText(formatINR(val));
      setPrincipalError(false);
    }
  };

  const handleInterestChange = (value) => {
    setInterestText(value);

    const num = parseFloat(value);

    if (!isNaN(num)) {
      if (num < 5) {
        setInterestError(true);
        setInterestRate(Math.max(num, 5));
      } else if (num <= 15) {
        setInterestError(false);
        setInterestRate(num);
      } else {
        setInterestError(true);
        setInterestRate(15);
      }
    }
  };

  const handleInterestBlur = () => {
    const num = parseFloat(interestText);

    if (isNaN(num) || num < 5) {
      setInterestText("5.00");
      setInterestRate(5);
    } else if (num > 15) {
      setInterestText("15.00");
      setInterestRate(15);
    } else {
      const roundedNum = Number(num.toFixed(2));

      setInterestText(roundedNum.toFixed(2));
      setInterestRate(roundedNum);
    }

    setInterestError(false);
  };

  const handleTenureChange = (value) => {
    setTenureText(value);
    const num = parseFloat(value);
    if (!isNaN(num)) {
      if (num < 12) {
        setTenureError(true);
        setTenure(num);
      } else if (num <= 360) {
        setTenureError(false);
        setTenure(num);
      } else {
        setTenureError(true);
      }
    }
  };

  const handleTenureBlur = () => {
    const num = parseFloat(tenureText);
    if (isNaN(num) || num < 12) {
      setTenureText("12");
      setTenure(12);
      setTenureError(false);
    } else if (num > 360) {
      setTenureText("360");
      setTenure(360);
      setTenureError(false);
    } else {
      setTenure(Math.round(num));
      setTenureText(Math.round(num).toString());
      setTenureError(false);
    }
  };

  const handlePrepaymentChange = (value) => {
    setPrepaymentText(value);
    const numeric = parseINR(value);
    if (!isNaN(numeric)) {
      if (numeric < 1000) {
        setPrepaymentError(true);
        setPrepaymentAmount(numeric);
      } else if (numeric <= 100000) {
        setPrepaymentError(false);
        setPrepaymentAmount(numeric);
        setPrepaymentText(formatINR(numeric));
      } else {
        setPrepaymentError(true);
      }
    }
  };

  const handlePrepaymentBlur = () => {
    let val = parseINR(prepaymentText);
    if (isNaN(val) || val < 1000) {
      setPrepaymentText(formatINR(1000));
      setPrepaymentAmount(1000);
      setPrepaymentError(false);
    } else if (val > 100000) {
      setPrepaymentText(formatINR(100000));
      setPrepaymentAmount(100000);
      setPrepaymentError(false);
    } else {
      setPrepaymentAmount(val);
      setPrepaymentText(formatINR(val));
      setPrepaymentError(false);
    }
  };

  const handlePrepaymentPenaltyChange = (value) => {
    setPrepaymentPenaltyText(value);
    const numeric = parseFloat(value);
    if (!isNaN(numeric)) {
      if (prepaymentPenaltyMode === "percent") {
        if (numeric < 1) {
          setPrepaymentPenaltyError(true);
          setPrepaymentPenalty(numeric);
        } else if (numeric <= 10) {
          setPrepaymentPenaltyError(false);
          setPrepaymentPenalty(numeric);
          setPrepaymentPenaltyText(numeric.toString());
        } else {
          setPrepaymentPenaltyError(true);
        }
      } else {
        const amountVal = parseINR(value);
        if (amountVal < 1000) {
          setPrepaymentPenaltyError(true);
          setPrepaymentPenalty(amountVal);
        } else if (amountVal <= 100000) {
          setPrepaymentPenaltyError(false);
          setPrepaymentPenalty(amountVal);
          setPrepaymentPenaltyText(formatINR(amountVal));
        } else {
          setPrepaymentPenaltyError(true);
        }
      }
    }
  };

  const handlePrepaymentPenaltyBlur = () => {
    if (prepaymentPenaltyMode === "percent") {
      const val = parseFloat(prepaymentPenaltyText);
      if (isNaN(val) || val < 1) {
        setPrepaymentPenaltyText("1");
        setPrepaymentPenalty(1);
        setPrepaymentPenaltyError(false);
      } else if (val > 10) {
        setPrepaymentPenaltyText("10");
        setPrepaymentPenalty(10);
        setPrepaymentPenaltyError(false);
      } else {
        setPrepaymentPenalty(val);
        setPrepaymentPenaltyText(val.toString());
        setPrepaymentPenaltyError(false);
      }
    } else {
      let val = parseINR(prepaymentPenaltyText);
      if (isNaN(val) || val < 1000) {
        setPrepaymentPenaltyText(formatINR(1000));
        setPrepaymentPenalty(1000);
        setPrepaymentPenaltyError(false);
      } else if (val > 100000) {
        setPrepaymentPenaltyText(formatINR(100000));
        setPrepaymentPenalty(100000);
        setPrepaymentPenaltyError(false);
      } else {
        setPrepaymentPenalty(val);
        setPrepaymentPenaltyText(formatINR(val));
        setPrepaymentPenaltyError(false);
      }
    }
  };

  const handleRefinanceChargeChange = (value) => {
    setRefinanceChargeText(value);
    const numeric = parseFloat(value);
    if (!isNaN(numeric)) {
      if (refinanceChargeMode === "percent") {
        if (numeric < 1) {
          setRefinanceChargeError(true);
          setRefinanceCharge(numeric);
        } else if (numeric <= 10) {
          setRefinanceChargeError(false);
          setRefinanceCharge(numeric);
          setRefinanceChargeText(numeric.toString());
        } else {
          setRefinanceChargeError(true);
        }
      } else {
        const amountVal = parseINR(value);
        if (amountVal < 1000) {
          setRefinanceChargeError(true);
          setRefinanceCharge(amountVal);
        } else if (amountVal <= 100000) {
          setRefinanceChargeError(false);
          setRefinanceCharge(amountVal);
          setRefinanceChargeText(formatINR(amountVal));
        } else {
          setRefinanceChargeError(true);
        }
      }
    }
  };

  const handleRefinanceChargeBlur = () => {
    if (refinanceChargeMode === "percent") {
      const val = parseFloat(refinanceChargeText);
      if (isNaN(val) || val < 0) {
        setRefinanceChargeText("1");
        setRefinanceCharge(1);
        setRefinanceChargeError(false);
      } else {
        setRefinanceCharge(val);
        setRefinanceChargeText(val.toString());
        setRefinanceChargeError(false);
      }
    } else {
      let val = parseINR(refinanceChargeText);
      if (isNaN(val) || val < 0) {
        setRefinanceChargeText(formatINR(0));
        setRefinanceCharge(0);
        setRefinanceChargeError(false);
      } else {
        setRefinanceCharge(val);
        setRefinanceChargeText(formatINR(val));
        setRefinanceChargeError(false);
      }
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Outstanding Principal */}
      <View style={styles.inputRow}>
        <View style={styles.inputLeft}>
          <Text variant="titleMedium" style={{ color: themeStyles.textColor }}>
            Outstanding Principal
          </Text>
        </View>
        <View style={styles.inputRight}>
          <TextInput
            mode="outlined"
            value={principalText}
            keyboardType="numeric"
            onChangeText={handlePrincipalChange}
            onBlur={handlePrincipalBlur}
            left={<TextInput.Affix text="₹" />}
            style={[styles.input, principalError && styles.inputError]}
            error={principalError}
          />
        </View>
      </View>

      <Slider
        style={styles.fullSlider}
        minimumValue={500000}
        maximumValue={10000000}
        value={principal}
        step={100000}
        minimumTrackTintColor={principalError ? "#ccc" : tileColor}
        maximumTrackTintColor="#ccc"
        thumbTintColor={principalError ? "#ccc" : tileColor}
        onValueChange={(value) => {
          const rounded = Math.round(value / 100000) * 100000;
          setPrincipal(rounded);
          setPrincipalText(formatINR(rounded));
          setPrincipalError(false);
        }}
      />

      {/* Remaining Tenure */}
      <View style={styles.inputRow}>
        <View style={styles.inputLeft}>
          <Text variant="titleMedium" style={{ color: themeStyles.textColor }}>
            Remaining Tenure (Months)
          </Text>
        </View>
        <View style={styles.inputRight}>
          <TextInput
            mode="outlined"
            value={tenureText}
            keyboardType="numeric"
            onChangeText={handleTenureChange}
            onBlur={handleTenureBlur}
            right={<TextInput.Affix text="M" />}
            style={[styles.input, tenureError && styles.inputError]}
            error={tenureError}
          />
        </View>
      </View>

      <Slider
        style={styles.fullSlider}
        minimumValue={12}
        maximumValue={360}
        value={tenure}
        step={1}
        minimumTrackTintColor={tenureError ? "#ccc" : tileColor}
        maximumTrackTintColor="#ccc"
        thumbTintColor={tenureError ? "#ccc" : tileColor}
        onValueChange={(value) => {
          setTenure(Math.round(value));
          setTenureText(Math.round(value).toString());
          setTenureError(false);
        }}
      />

      {/* Rate of Interest */}
      <View style={styles.inputRow}>
        <View style={styles.inputLeft}>
          <Text variant="titleMedium" style={{ color: themeStyles.textColor }}>
            Rate of Interest (%)
          </Text>
        </View>
        <View style={styles.inputRight}>
          <TextInput
            mode="outlined"
            value={interestText}
            keyboardType="numeric"
            onChangeText={handleInterestChange}
            onBlur={handleInterestBlur}
            style={[styles.input, interestError && styles.inputError]}
            error={interestError}
          />
        </View>
      </View>

      <Slider
        style={styles.fullSlider}
        minimumValue={5}
        maximumValue={15}
        value={interestRate}
        step={0.01}
        minimumTrackTintColor={interestError ? "#ccc" : tileColor}
        maximumTrackTintColor="#ccc"
        thumbTintColor={interestError ? "#ccc" : tileColor}
        onValueChange={(value) => {
          setInterestRate(value);
          setInterestText(value.toFixed(2));
          setInterestError(false);
        }}
      />

      {/* Prepayment Schedule */}
      <Text
        variant="titleMedium"
        style={[styles.sectionLabel, { color: themeStyles.textColor }]}
      >
        Prepayment Schedule
      </Text>
      <View style={styles.inputRow}>
        <View style={styles.inputLeft}>
          <Dropdown
            label=""
            value={prepaymentType}
            onSelect={setPrepaymentType}
            options={prepaymentOptions}
            placeholder="Select schedule"
            style={[styles.input]}
            hideMenuHeader
            mode="outlined"
          />
        </View>
        <View style={styles.inputRight}>
          <TextInput
            mode="outlined"
            value={prepaymentText}
            keyboardType="numeric"
            onChangeText={handlePrepaymentChange}
            onBlur={handlePrepaymentBlur}
            left={<TextInput.Affix text="₹" />}
            style={[styles.input, prepaymentError && styles.inputError]}
            error={prepaymentError}
          />
        </View>
      </View>

      {/* Prepayment Penalty */}
      <Text
        variant="titleMedium"
        style={[styles.sectionLabel, { color: themeStyles.textColor }]}
      >
        Prepayment Penalty
      </Text>
      <View style={styles.inputRow}>
        <View style={styles.inputLeft}>
          <View style={styles.radioButtonContainer}>
            <View style={styles.radioButtonItem}>
              <RadioButton
                value="amount"
                status={
                  prepaymentPenaltyMode === "amount" ? "checked" : "unchecked"
                }
                onPress={() => {
                  setPrepaymentPenaltyMode("amount");
                  // Convert current percent value to amount if switching from percent
                  if (
                    prepaymentPenaltyMode === "percent" &&
                    prepaymentPenalty > 0
                  ) {
                    const convertedAmount = Math.round(
                      (prepaymentPenalty / 100) * principal,
                    );
                    setPrepaymentPenaltyText(formatINR(convertedAmount));
                    setPrepaymentPenalty(convertedAmount);
                  } else {
                    setPrepaymentPenaltyText(formatINR(prepaymentPenalty));
                  }
                  setPrepaymentPenaltyError(false);
                }}
              />
              <Text
                style={[styles.radioLabel, { color: themeStyles.textColor }]}
              >
                ₹
              </Text>
            </View>
            <View style={styles.radioButtonItem}>
              <RadioButton
                value="percent"
                status={
                  prepaymentPenaltyMode === "percent" ? "checked" : "unchecked"
                }
                onPress={() => {
                  setPrepaymentPenaltyMode("percent");
                  // Convert current amount value to percent if switching from amount
                  if (
                    prepaymentPenaltyMode === "amount" &&
                    prepaymentPenalty > 0
                  ) {
                    const convertedPercent =
                      Math.round((prepaymentPenalty / principal) * 100 * 100) /
                      100; // Round to 2 decimal places
                    setPrepaymentPenaltyText(convertedPercent.toString());
                    setPrepaymentPenalty(convertedPercent);
                  } else {
                    setPrepaymentPenaltyText(prepaymentPenalty.toString());
                  }
                  setPrepaymentPenaltyError(false);
                }}
              />
              <Text
                style={[styles.radioLabel, { color: themeStyles.textColor }]}
              >
                %
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.inputRight}>
          <TextInput
            mode="outlined"
            value={prepaymentPenaltyText}
            keyboardType="numeric"
            onChangeText={handlePrepaymentPenaltyChange}
            onBlur={handlePrepaymentPenaltyBlur}
            left={<TextInput.Affix text={prepaymentPenaltyAffix} />}
            style={[styles.input, prepaymentPenaltyError && styles.inputError]}
            error={prepaymentPenaltyError}
          />
        </View>
      </View>

      {/* Loan Refinance Charge */}
      <Text
        variant="titleMedium"
        style={[styles.sectionLabel, { color: themeStyles.textColor }]}
      >
        Loan Refinance Charge
      </Text>
      <View style={styles.inputRow}>
        <View style={styles.inputLeft}>
          <View style={styles.radioButtonContainer}>
            <View style={styles.radioButtonItem}>
              <RadioButton
                value="amount"
                status={
                  refinanceChargeMode === "amount" ? "checked" : "unchecked"
                }
                onPress={() => {
                  setRefinanceChargeMode("amount");
                  // Convert current percent value to amount if switching from percent
                  if (
                    refinanceChargeMode === "percent" &&
                    refinanceCharge > 0
                  ) {
                    const convertedAmount = Math.round(
                      (refinanceCharge / 100) * principal,
                    );
                    setRefinanceChargeText(formatINR(convertedAmount));
                    setRefinanceCharge(convertedAmount);
                  } else {
                    setRefinanceChargeText(formatINR(refinanceCharge));
                  }
                  setRefinanceChargeError(false);
                }}
              />
              <Text
                style={[styles.radioLabel, { color: themeStyles.textColor }]}
              >
                ₹
              </Text>
            </View>
            <View style={styles.radioButtonItem}>
              <RadioButton
                value="percent"
                status={
                  refinanceChargeMode === "percent" ? "checked" : "unchecked"
                }
                onPress={() => {
                  setRefinanceChargeMode("percent");
                  // Convert current amount value to percent if switching from amount
                  if (refinanceChargeMode === "amount" && refinanceCharge > 0) {
                    const convertedPercent =
                      Math.round((refinanceCharge / principal) * 100 * 100) /
                      100; // Round to 2 decimal places
                    setRefinanceChargeText(convertedPercent.toString());
                    setRefinanceCharge(convertedPercent);
                  } else {
                    setRefinanceChargeText(refinanceCharge.toString());
                  }
                  setRefinanceChargeError(false);
                }}
              />
              <Text
                style={[styles.radioLabel, { color: themeStyles.textColor }]}
              >
                %
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.inputRight}>
          <TextInput
            mode="outlined"
            value={refinanceChargeText}
            keyboardType="numeric"
            onChangeText={handleRefinanceChargeChange}
            onBlur={handleRefinanceChargeBlur}
            left={<TextInput.Affix text={refinanceChargeAffix} />}
            style={[styles.input, refinanceChargeError && styles.inputError]}
            error={refinanceChargeError}
          />
        </View>
      </View>

      {/* Results Section */}
      <View
        style={[
          styles.resultsContainer,
          { backgroundColor: themeStyles.resultsBackground },
        ]}
      >
        <Text
          variant="titleLarge"
          style={[styles.resultsTitle, { color: themeStyles.textColor }]}
        >
          Prepayment Analysis
        </Text>

        <View style={styles.resultRow}>
          <Text
            variant="bodyMedium"
            style={[styles.resultLabel, { color: themeStyles.textColor }]}
          >
            Total Prepayment:
          </Text>
          <Text
            variant="titleMedium"
            style={[styles.resultValue, { color: themeStyles.textColor }]}
          >
            {`₹${formatINR(result.totalPrepayment)}`}
          </Text>
        </View>

        <View style={styles.resultRow}>
          <Text
            variant="bodyMedium"
            style={[styles.resultLabel, { color: themeStyles.textColor }]}
          >
            Original Interest:
          </Text>
          <Text
            variant="titleMedium"
            style={[styles.resultValue, { color: themeStyles.textColor }]}
          >
            {`₹${formatINR(result.originalTotalInterest)}`}
          </Text>
        </View>

        <View style={styles.resultRow}>
          <Text
            variant="bodyMedium"
            style={[styles.resultLabel, { color: themeStyles.textColor }]}
          >
            Interest Paid:
          </Text>
          <Text
            variant="titleMedium"
            style={[styles.resultValue, { color: themeStyles.errorTextColor }]}
          >
            {`₹${formatINR(result.totalInterest)}`}
          </Text>
        </View>

        <View style={styles.resultRow}>
          <Text
            variant="bodyMedium"
            style={[styles.resultLabel, { color: themeStyles.textColor }]}
          >
            Interest Saved:
          </Text>
          <Text
            variant="titleMedium"
            style={[
              styles.resultValue,
              { color: themeStyles.successTextColor },
            ]}
          >
            {`₹${formatINR(result.interestSaved)}`}
          </Text>
        </View>

        <View style={styles.resultRow}>
          <Text
            variant="bodyMedium"
            style={[styles.resultLabel, { color: themeStyles.textColor }]}
          >
            Original Tenure:
          </Text>
          <Text
            variant="titleMedium"
            style={[styles.resultValue, { color: themeStyles.textColor }]}
          >
            {`${tenure} months`}
          </Text>
        </View>

        <View style={styles.resultRow}>
          <Text
            variant="bodyMedium"
            style={[styles.resultLabel, { color: themeStyles.textColor }]}
          >
            Actual Tenure:
          </Text>
          <Text
            variant="titleMedium"
            style={[styles.resultValue, { color: themeStyles.textColor }]}
          >
            {`${result.actualTenure} months`}
          </Text>
        </View>

        <View style={styles.resultRow}>
          <Text
            variant="bodyMedium"
            style={[styles.resultLabel, { color: themeStyles.textColor }]}
          >
            Time Saved:
          </Text>
          <Text
            variant="titleMedium"
            style={[styles.resultValue, { color: themeStyles.infoTextColor }]}
          >
            {`${result.timeSavedMonths} months`}
          </Text>
        </View>

        {(result.totalPenalty > 0 || result.totalRefinance > 0) && (
          <View style={styles.resultRow}>
            <Text
              variant="bodyMedium"
              style={[styles.resultLabel, { color: themeStyles.textColor }]}
            >
              Additional Charges:
            </Text>
            <Text
              variant="titleMedium"
              style={[
                styles.resultValue,
                { color: themeStyles.warningTextColor },
              ]}
            >
              {`₹${formatINR(result.totalAdditionalCharges)}`}
            </Text>
          </View>
        )}
      </View>

      {/* Loan Schedule Table */}
      <DataTableComponent
        data={result.schedule}
        formatINR={formatINR}
        columns={[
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
            key: "prepayment",
            title: "Prepayment",
            dataIndex: "prepayment",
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
        ]}
        pagination={result.schedule.length > 12}
        numberOfItemsPerPage={12}
        searchable={false}
        searchPlaceholder="Search loan schedule..."
        horizontalScroll={true}
        cellTextStyle={{ fontSize: 12 }}
        headerTextStyle={{ fontSize: 12 }}
        style={{ marginTop: 20 }}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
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
  input: {
    flex: 1,
  },
  inputError: {
    borderColor: "#f44336",
  },
  fullSlider: {
    width: "100%",
    height: 40,
    marginBottom: 16,
  },
  dropdownButton: {
    flex: 1,
    justifyContent: "flex-start",
  },
  sectionLabel: {
    marginBottom: 8,
  },
  radioButtonContainer: {
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
  },
  radioButtonItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 16,
  },
  radioLabel: {
    fontSize: 16,
    marginLeft: 8,
  },
  resultsContainer: {
    backgroundColor: "#f5f5f5",
    marginTop: 20,
    padding: 16,
    borderRadius: 8,
  },
  resultsTitle: {
    textAlign: "center",
    marginBottom: 16,
    fontWeight: "bold",
  },
  resultRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  resultLabel: {
    flex: 1,
  },
  resultValue: {
    flex: 1,
    textAlign: "right",
    fontWeight: "bold",
  },
});

export default LoanPrepaymentCalculator;
