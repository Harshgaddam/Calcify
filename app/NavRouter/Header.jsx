import { useNavigation } from "@react-navigation/native";
import { View } from "react-native";
import { Appbar, Switch } from "react-native-paper";
import { useThemeContext } from "../../contexts/ThemeContext";

const Header = () => {
  const { isDarkMode, toggleTheme } = useThemeContext();
  const navigation = useNavigation();

  return (
    <Appbar.Header mode="small">
      <View
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 10,
        }}
      >
        <Appbar.Action
          icon="percent"
          onPress={() => navigation.navigate("Home")}
        />
        <View style={{ flex: 1 }} />
        <Switch value={isDarkMode} onValueChange={toggleTheme} />
      </View>
    </Appbar.Header>
  );
};

export default Header;
