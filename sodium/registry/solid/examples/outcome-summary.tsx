import { OutcomeSummary } from "@/components/ui/outcome-summary"

export function Example() {
  return (
    <div style={{ width: "min(100%, 28rem)", "min-width": "0" }}>
      <OutcomeSummary
        verified={[
          "All 10 auth tests pass, including the new renewal test",
          "Tokens renew 60 seconds before expiry in staging",
        ]}
        assumed={["Clients retry once after a 401"]}
        incomplete={["Mobile app not tested: no simulator in this environment"]}
      />
    </div>
  )
}
