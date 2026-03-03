import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const GridItem = ({ item, onPress }) => {
  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: item.color || "#b1be4e" }]}
      onPress={() => onPress?.(item)}
      activeOpacity={0.8}
    >
      <View>
        <Text style={styles.title}>{item.title}</Text>
        {item.subtitle && <Text style={styles.subtitle}>{item.subtitle}</Text>}
      </View>
    </TouchableOpacity>
  );
};

export default GridItem;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: 20,
    padding: 16,
    justifyContent: "center",
  },
  title: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
  },
  subtitle: {
    color: "rgba(255,255,255,0.8)",
    marginTop: 6,
    fontSize: 13,
  },
});
