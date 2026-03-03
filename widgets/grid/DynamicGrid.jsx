import { useEffect, useState } from "react";
import { FlatList, StyleSheet, useWindowDimensions, View } from "react-native";
import { GRID_DATA } from "../../data/GridData.js";
import GridItem from "./GridItem";

const SPACING = 12;
const COLUMNS = 2;

const DynamicGrid = ({ parentPaddingHorizontal = 20, navigation }) => {
  const [gridData, setGridData] = useState([]);
  const { width: screenWidth } = useWindowDimensions();

  useEffect(() => {
    setGridData(GRID_DATA);
  }, []);

  // Use parent padding (default 20px) or measure actual parent padding
  const usableWidth = screenWidth - parentPaddingHorizontal * 2;

  // Item width for exactly 2 columns with spacing
  const itemSize = (usableWidth - SPACING * (COLUMNS - 1)) / COLUMNS;

  const handlePress = (item) => {
    navigation.navigate("Calculator", { item });
  };

  return (
    <FlatList
      data={gridData}
      numColumns={COLUMNS}
      keyExtractor={(item) => item.id.toString()}
      contentContainerStyle={styles.container}
      columnWrapperStyle={{ gap: SPACING }}
      renderItem={({ item }) => (
        <View style={{ width: itemSize }}>
          <GridItem item={item} onPress={handlePress} />
        </View>
      )}
      ItemSeparatorComponent={() => <View style={{ height: SPACING }} />}
    />
  );
};

export default DynamicGrid;

const styles = StyleSheet.create({
  container: {
    paddingBottom: 30,
  },
});
