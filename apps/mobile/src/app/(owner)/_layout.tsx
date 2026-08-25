import { NativeTabs } from "expo-router/unstable-native-tabs";
import React from "react";

const PRIMARY = "#FF6B35";
const BACKGROUND = "#FFF8F4";
const ACTIVE_CIRCLE = "#FFE5D8";
const INACTIVE = "#9A9A9A";

export default function OwnerLayout() {
  return (
    <NativeTabs
      backgroundColor={BACKGROUND}
      tintColor={PRIMARY}
      iconColor={INACTIVE}
      indicatorColor={ACTIVE_CIRCLE}
      labelStyle={{
        fontSize: 14,
        fontWeight: "700",
      }}
      badgeBackgroundColor={PRIMARY}
    >
      <NativeTabs.Trigger name="(index)">
        <NativeTabs.Trigger.Label>Orders</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="shippingbox.fill"
          md="local_shipping"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="menu">
        <NativeTabs.Trigger.Label>Menu</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="menucard.fill"
          md="restaurant_menu"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="analytics">
        <NativeTabs.Trigger.Label>Analytics</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="chart.bar.fill"
          md="bar_chart"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="person.crop.circle.fill"
          md="account_circle"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}