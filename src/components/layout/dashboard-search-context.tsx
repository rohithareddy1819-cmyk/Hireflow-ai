"use client";

import * as React from "react";

interface DashboardSearchContextValue {
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
}

const DashboardSearchContext =
  React.createContext<DashboardSearchContextValue | null>(null);

export function DashboardSearchProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [searchQuery, setSearchQuery] = React.useState("");

  const value = React.useMemo(
    () => ({ searchQuery, setSearchQuery }),
    [searchQuery]
  );

  return (
    <DashboardSearchContext.Provider value={value}>
      {children}
    </DashboardSearchContext.Provider>
  );
}

export function useDashboardSearch(): DashboardSearchContextValue {
  const ctx = React.useContext(DashboardSearchContext);
  if (!ctx) {
    return {
      searchQuery: "",
      setSearchQuery: () => {},
    };
  }
  return ctx;
}

