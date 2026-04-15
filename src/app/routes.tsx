import { createBrowserRouter } from "react-router";
import { Login } from "./pages/Login";
import { Signup } from "./pages/Signup";
import { Dashboard } from "./pages/Dashboard";
import { UploadStatement } from "./pages/UploadStatement";
import { Transactions } from "./pages/Transactions";
import { SpendingAnalysis } from "./pages/SpendingAnalysis";
import { BudgetSetup } from "./pages/BudgetSetup";
import { BudgetReport } from "./pages/BudgetReport";
import { InvestmentAdvisor } from "./pages/InvestmentAdvisor";
import { InvestmentResult } from "./pages/InvestmentResult";
import { FinancialHealth } from "./pages/FinancialHealth";
import { SMSParser } from "./pages/SMSParser";
import { AddTransaction } from "./pages/AddTransaction";
import { Profile } from "./pages/Profile";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Login,
  },
  {
    path: "/signup",
    Component: Signup,
  },
  {
    path: "/dashboard",
    Component: Dashboard,
  },
  {
    path: "/upload",
    Component: UploadStatement,
  },
  {
    path: "/transactions",
    Component: Transactions,
  },
  {
    path: "/spending-analysis",
    Component: SpendingAnalysis,
  },
  {
    path: "/budget-setup",
    Component: BudgetSetup,
  },
  {
    path: "/budget-report",
    Component: BudgetReport,
  },
  {
    path: "/investment-advisor",
    Component: InvestmentAdvisor,
  },
  {
    path: "/investment-result",
    Component: InvestmentResult,
  },
  {
    path: "/financial-health",
    Component: FinancialHealth,
  },
  {
    path: "/sms-parser",
    Component: SMSParser,
  },
  {
    path: "/profile",
    Component: Profile,
  },
  {
    path: "/add",
    Component: AddTransaction,
  },
]);
