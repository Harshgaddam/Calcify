import { StyleSheet, Text, View } from "react-native";
import { PieChart } from "react-native-gifted-charts";
import { useTheme } from "react-native-paper";

const formatINR = (num) => {
  if (num == null || isNaN(num)) {
    return "0";
  }
  return Number(num).toLocaleString("en-IN");
};

const ChartWidget = ({
  chartType = "donut",
  data,
  radius = 120,
  innerRadius = 60,
  centerLabel,
  centerValue,
  displayInterest,
  legendItems,
  title,
  subtitle,
  emiLabel,
  emiValue,
  showEmiInline = false,
  colors = {},
}) => {
  const theme = useTheme();

  const defaultCenterLabelComponent = () => (
    <View style={styles.centerLabel}>
      <Text
        style={[
          styles.centerLabelText,
          { color: theme.dark ? "#000000" : theme.colors.onBackground },
        ]}
      >
        {centerLabel}
      </Text>
      <Text
        style={[
          styles.centerLabelValue,
          { color: theme.dark ? "#000000" : theme.colors.onBackground },
        ]}
      >
        ₹{formatINR(Math.round(centerValue))}
      </Text>
    </View>
  );

  return (
    <View style={styles.chartContainer}>
      {showEmiInline && emiLabel && emiValue && (
        <View style={styles.titleRow}>
          <View style={styles.emiInline}>
            <Text
              variant="bodyMedium"
              style={[
                styles.emiLabelInline,
                { color: theme.colors.onSurfaceVariant },
              ]}
            >
              {emiLabel}:
            </Text>
            <Text
              variant="titleLarge"
              style={[styles.emiValueInline, { color: colors.primary || "#5294E5" }]}
            >
              ₹{formatINR(Math.round(emiValue))}
            </Text>
          </View>
        </View>
      )}
      
      {title && (
        <View style={styles.titleRow}>
          <Text
            variant="titleMedium"
            style={{ color: theme.colors.onSurface }}
          >
            {title}
          </Text>
        </View>
      )}
      
      {subtitle && (
        <Text
          variant="bodySmall"
          style={[styles.loanType, { color: theme.colors.onSurfaceVariant }]}
        >
          {subtitle}
        </Text>
      )}
      
      <PieChart
        data={data}
        donut={chartType === "donut"}
        radius={radius}
        innerRadius={innerRadius}
        innerCircleColor={theme.dark ? theme.colors.background : '#f5f5f5'}
        centerLabelComponent={() => {
          const total = legendItems?.reduce((sum, item) => sum + item.value, 0) || 0;
          
          return (
            <View style={{justifyContent: 'center', alignItems: 'center'}}>
              <Text style={{fontSize: 16, fontWeight: "bold", color: theme.dark ? 'white' : theme.colors.onBackground}}>
                Total
              </Text>
              <Text style={{fontSize: 16, color: '#4CAF50', fontWeight: 'bold'}}>
                ₹{formatINR(Math.round(total))}
              </Text>
            </View>
          );
        }}
      />
      
      {legendItems && (
        <View style={[
          styles.legendContainer,
          legendItems.length > 2 && styles.legendContainerVertical
        ]}>
          {legendItems.map((item, index) => (
            <View key={index} style={[
              styles.legendItem,
              legendItems.length > 2 && styles.legendItemVertical
            ]}>
              <View
                style={[
                  styles.legendColor,
                  { backgroundColor: item.color },
                ]}
              />
              <Text style={{ color: theme.dark ? '#FFFFFF' : '#000000', fontWeight: 'bold' }}>
                {item.label}: ₹{formatINR(Math.round(item.value))}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  chartContainer: {
    alignItems: "center",
    marginTop: 20,
  },
  centerLabel: {
    justifyContent: "center",
    alignItems: "center",
  },
  centerLabelText: {
    fontSize: 12,
  },
  centerLabelValue: {
    fontSize: 16,
    fontWeight: "bold",
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  emiInline: {
    flexDirection: "row",
    alignItems: "center",
  },
  emiLabelInline: {
    marginRight: 8,
    fontWeight: "bold",
  },
  emiValueInline: {
    fontWeight: "bold",
  },
  loanType: {
    textAlign: "center",
    marginBottom: 10,
  },
  legendContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    marginTop: 20,
  },
  legendContainerVertical: {
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  legendItemVertical: {
    justifyContent: "center",
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 4,
  },
});

export default ChartWidget;
