/**
 * App.tsx – Root component.
 * Single-screen MVP: renders LiveLeadsScreen only.
 */
import React from "react";
import LiveLeadsScreen from "./screens/LiveLeadsScreen";

const App: React.FC = () => {
  return <LiveLeadsScreen />;
};

export default App;
