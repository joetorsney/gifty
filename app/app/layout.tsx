import { AppHeader } from "./header";

// Shared shell for every signed-in page. proxy.ts guards the whole /app prefix.
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex flex-1 flex-col">
      <AppHeader />
      {children}
    </div>
  );
}
