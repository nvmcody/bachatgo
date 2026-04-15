import { RouterProvider } from "react-router";
import { router } from "./routes";
import { ThemeProvider } from "./components/ThemeProvider";
import { MobileSmsSync } from "./components/MobileSmsSync";

export default function App() {
  return (
    <ThemeProvider>
      <MobileSmsSync />
      <RouterProvider router={router} />
    </ThemeProvider>
  );
}
