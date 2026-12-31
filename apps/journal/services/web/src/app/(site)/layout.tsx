import { SiteFooter } from "@/components/site-footer";
import { canWrite } from "@/lib/server-api";

/** Every page but the editor, which fills the window. */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="flex-1">{children}</div>
      <SiteFooter canWrite={await canWrite()} />
    </>
  );
}
