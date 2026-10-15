import React from "react";
import { View, StyleSheet, ViewStyle } from "react-native";
import {
  Utensils,
  ShoppingBag,
  Car,
  FileText,
  Gamepad2,
  HeartPulse,
  GraduationCap,
  Briefcase,
  Laptop,
  TrendingUp,
  RotateCcw,
  MoreHorizontal,
  CircleDollarSign,
  type LucideIcon,
} from "lucide-react-native";

interface CategoryIconProps {
  name: string;
  color: string;
  size?: number;
  iconSize?: number;
  style?: ViewStyle;
}

const ICON_MAP: Record<string, LucideIcon> = {
  Utensils,
  ShoppingBag,
  Car,
  FileText,
  Gamepad2,
  HeartPulse,
  GraduationCap,
  Briefcase,
  Laptop,
  TrendingUp,
  RotateCcw,
  MoreHorizontal,
};

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  name,
  color,
  size = 40,
  iconSize = 20,
  style,
}) => {
  const IconComponent = ICON_MAP[name] || CircleDollarSign;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.35),
          backgroundColor: `${color}1F`, // ~12% opacity tint
          borderColor: `${color}33`,
        },
        style,
      ]}
    >
      <IconComponent size={iconSize} color={color} strokeWidth={2.2} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
});
