import { Image } from "react-native";

export function AppMark({ height = 156 }: { height?: number }) {
  return (
    <Image
      source={require("../../assets/images/puzzle-cat.png")}
      accessible={false}
      resizeMode="contain"
      style={{ width: "100%", height }}
    />
  );
}
