import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useTheme, fonts } from "@/theme";
import { Category, CategoryType } from "../types";
import { useCategories } from "@/features/categories/hooks";
import { CategoryIcon } from "./CategoryIcon";
import { X, Check } from "lucide-react-native";

interface CategoryPickerSheetProps {
  visible: boolean;
  selectedCategoryId?: string;
  initialType?: CategoryType;
  onSelectCategory: (category: Category, subcategory?: string) => void;
  onClose: () => void;
}

export const CategoryPickerSheet: React.FC<CategoryPickerSheetProps> = ({
  visible,
  selectedCategoryId,
  initialType = "expense",
  onSelectCategory,
  onClose,
}) => {
  const categoryList = useCategories();
  const { colors } = useTheme();
  const [activeType, setActiveType] = useState<CategoryType>(initialType);
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);

  const categories = categoryList.filter((c) => c.type === activeType);

  const handlePickCategory = (cat: Category) => {
    Haptics.selectionAsync();
    setActiveCategory(cat);
    if (!cat.subcategories || cat.subcategories.length === 0) {
      onSelectCategory(cat);
      onClose();
    }
  };

  const handlePickSubcategory = (subcat: string) => {
    Haptics.selectionAsync();
    if (activeCategory) {
      onSelectCategory(activeCategory, subcat);
      onClose();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <SafeAreaView style={[styles.sheet, { backgroundColor: colors.surface }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View>
              <Text style={[styles.title, { color: colors.text, fontFamily: fonts.bold }]}>
                Select Category
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                Pick a category or subcategory
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <X size={18} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Type Toggle: Expense vs Income */}
          <View style={[styles.typeToggle, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
            <TouchableOpacity
              style={[
                styles.typePill,
                activeType === "expense" && { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={() => {
                Haptics.selectionAsync();
                setActiveType("expense");
                setActiveCategory(null);
              }}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.typeText,
                  {
                    color: activeType === "expense" ? colors.primary : colors.textSecondary,
                    fontFamily: activeType === "expense" ? fonts.bold : fonts.medium,
                  },
                ]}
              >
                Expense
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.typePill,
                activeType === "income" && { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={() => {
                Haptics.selectionAsync();
                setActiveType("income");
                setActiveCategory(null);
              }}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.typeText,
                  {
                    color: activeType === "income" ? colors.primary : colors.textSecondary,
                    fontFamily: activeType === "income" ? fonts.bold : fonts.medium,
                  },
                ]}
              >
                Income
              </Text>
            </TouchableOpacity>
          </View>

          {/* Category List */}
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.grid}>
              {categories.map((cat) => {
                const isSelected = selectedCategoryId === cat.id || activeCategory?.id === cat.id;

                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryCard,
                      {
                        backgroundColor: isSelected ? colors.surfaceElevated : colors.surface,
                        borderColor: isSelected ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => handlePickCategory(cat)}
                    activeOpacity={0.7}
                  >
                    <CategoryIcon name={cat.icon} color={cat.color} size={38} iconSize={19} />
                    <Text
                      style={[
                        styles.catName,
                        {
                          color: colors.text,
                          fontFamily: isSelected ? fonts.bold : fonts.medium,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {cat.name}
                    </Text>
                    {isSelected && (
                      <View style={[styles.checkBadge, { backgroundColor: colors.primary }]}>
                        <Check size={11} color={colors.onPrimary} strokeWidth={3} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Subcategories (if selected category has any) */}
            {activeCategory && activeCategory.subcategories && (
              <View style={[styles.subcatSection, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                <Text style={[styles.subcatTitle, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
                  {activeCategory.name.toUpperCase()} SUBCATEGORIES
                </Text>
                <View style={styles.subcatWrap}>
                  <TouchableOpacity
                    style={[styles.subcatChip, { backgroundColor: colors.primary }]}
                    onPress={() => {
                      onSelectCategory(activeCategory);
                      onClose();
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.subcatText, { color: colors.onPrimary, fontFamily: fonts.bold }]}>
                      General {activeCategory.name}
                    </Text>
                  </TouchableOpacity>

                  {activeCategory.subcategories.map((sub) => (
                    <TouchableOpacity
                      key={sub}
                      style={[styles.subcatChip, { backgroundColor: colors.surface, borderColor: colors.border }]}
                      onPress={() => handlePickSubcategory(sub)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.subcatText, { color: colors.text, fontFamily: fonts.medium }]}>
                        {sub}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "85%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  typeToggle: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginTop: 14,
    marginBottom: 8,
    padding: 3,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  typePill: {
    flex: 1,
    paddingVertical: 7,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "transparent",
  },
  typeText: {
    fontSize: 13,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 16,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  categoryCard: {
    width: "48%",
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    position: "relative",
  },
  catName: {
    fontSize: 12,
    flex: 1,
  },
  checkBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  subcatSection: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    marginTop: 6,
  },
  subcatTitle: {
    fontSize: 11,
    letterSpacing: 0.6,
  },
  subcatWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  subcatChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "transparent",
  },
  subcatText: {
    fontSize: 12,
  },
});
