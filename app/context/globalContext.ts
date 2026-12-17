import { createContext, useContext } from "react";
import type CustomContextType from "~/types/customContextType";

export const GlobalContext = createContext<CustomContextType | null>(null);

export default function useGlobalContext() {
  const contextValue = useContext(GlobalContext);

  if (!contextValue) throw "error";

  return contextValue;
}
