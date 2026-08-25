import { NativeTabs } from "expo-router/unstable-native-tabs";
import React from "react";

const PRIMARY = "#FF6B35";
const BACKGROUND = "#FFF8F4";
const ACTIVE_CIRCLE = "#FFE5D8";
const INACTIVE = "#9A9A9A";

export default function DriverLayout() {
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
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="house.fill"
          md="home"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="active">
        <NativeTabs.Trigger.Label>Active</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf= "car.fill"
          md="local_shipping"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="history">
        <NativeTabs.Trigger.Label>History</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="clock.fill"
          md="history"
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