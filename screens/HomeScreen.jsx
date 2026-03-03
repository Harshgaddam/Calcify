import { StyleSheet, View } from "react-native";
import { useTheme } from "react-native-paper";
import DynamicGrid from "../widgets/grid/DynamicGrid";

const HomeScreen = ({ navigation }) => {
  const theme = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.gridWrapper}>
        <DynamicGrid navigation={navigation} />
      </View>
    </View>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gridWrapper: {
    flex: 1,
    paddingLeft: 20,
    paddingRight: 20,
    paddingTop: 8,
  },
});
