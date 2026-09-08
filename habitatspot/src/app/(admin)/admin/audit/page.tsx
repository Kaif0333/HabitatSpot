import type { Metadata } from "next";
import { AdminPageShell } from "../../_shell";

/**
 * The audit log.
 *
 * Plain English: every action an administrator takes is written here and can
 * never be edited or deleted afterwards, by anyone, including us. Ticket HS-078
 * writes it.
 */
export const metadata: Metadata = {
  title: "Audit log",
};

export default function Page() {
  return (
    <AdminPageShell
      overline={"Admin"}
      title={"Audit log"}
      lead={"Every administrative action, in order, with no way to edit or delete a line afterwards."}
      sections={[
        "Filter",
        "One row per action",
        "Export",
        "How long we keep it",
      ]}
      checkpoint={"80 %"}
    />
  );
}
