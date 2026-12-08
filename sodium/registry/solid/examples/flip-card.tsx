import { FlipCard } from "@/components/ui/flip-card"

export function Example() {
  return (
    <FlipCard
      front={() => (
        <>
          <div data-flip-index="">STUDY / 01</div>
          <div data-flip-art="">
            <svg viewBox="0 0 160 160" fill="none">
              <circle cx="80" cy="80" r="56" stroke="currentColor" stroke-width="1.5" />
              <rect x="40" y="40" width="80" height="80" stroke="currentColor" stroke-width="1.5" />
              <circle cx="80" cy="80" r="16" fill="currentColor" />
            </svg>
          </div>
          <div data-flip-footer="">
            <strong>Disc</strong>
            <span>ED. 01</span>
          </div>
        </>
      )}
      back={() => (
        <>
          <div data-flip-index="">SPEC / 01</div>
          <strong>Dimensions</strong>
          <dl>
            <div>
              <dt>Diameter</dt>
              <dd>112 mm</dd>
            </div>
            <div>
              <dt>Square</dt>
              <dd>80 mm</dd>
            </div>
            <div>
              <dt>Core</dt>
              <dd>32 mm</dd>
            </div>
            <div>
              <dt>Material</dt>
              <dd>Graphite</dd>
            </div>
          </dl>
        </>
      )}
    />
  )
}
