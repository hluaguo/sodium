import { YearInReview, type YearItem } from "@/components/ui/year-in-review"

const books: YearItem[] = (
  [
    ["Middlemarch", "George Eliot", 880, "02-03", "03-15", "Novels"],
    ["Frankenstein", "Mary Shelley", 273, "01-02", "01-11", "Gothic and strange"],
    ["The Time Machine", "H. G. Wells", 118, "07-18", "07-18", "Gothic and strange"],
    ["Pride and Prejudice", "Jane Austen", 435, "01-13", "01-29", "Novels"],
    ["Moby-Dick", "Herman Melville", 720, "08-04", "09-06", "Adventure"],
    ["The Odyssey", "Homer", 541, "06-02", "06-23", "Adventure"],
    ["Dracula", "Bram Stoker", 454, "10-14", "10-27", "Gothic and strange"],
    ["Jane Eyre", "Charlotte Brontë", 624, "03-17", "04-09", "Novels"],
    ["The Awakening", "Kate Chopin", 221, "07-19", "07-23", "Novels"],
    ["Walden", "Henry David Thoreau", 352, "05-02", "05-24", "Essays and ideas"],
    ["Meditations", "Marcus Aurelius", 254, "04-12", "04-30", "Essays and ideas"],
    ["Candide", "Voltaire", 128, "07-02", "07-03", "Adventure"],
    ["The Metamorphosis", "Franz Kafka", 104, "07-05", "07-06", "Gothic and strange"],
    ["Great Expectations", "Charles Dickens", 544, "11-02", "11-24", "Novels"],
    ["Wuthering Heights", "Emily Brontë", 416, "09-28", "10-12", "Gothic and strange"],
    ["The Turn of the Screw", "Henry James", 140, "10-29", "10-31", "Gothic and strange"],
    ["Little Women", "Louisa May Alcott", 528, "11-26", "12-13", "Novels"],
    ["Emma", "Jane Austen", 474, "09-08", "09-26", "Novels"],
    ["The Picture of Dorian Gray", "Oscar Wilde", 304, "06-25", "06-30", "Gothic and strange"],
    ["Sense and Sensibility", "Jane Austen", 409, "12-14", "12-23", "Novels"],
    ["Treasure Island", "Robert Louis Stevenson", 240, "07-08", "07-11", "Adventure"],
    ["A Room of One’s Own", "Virginia Woolf", 128, "05-26", "05-28", "Essays and ideas"],
    ["Mrs Dalloway", "Virginia Woolf", 224, "07-25", "07-30", "Novels"],
    ["The Souls of Black Folk", "W. E. B. Du Bois", 288, "07-12", "07-17", "Essays and ideas"],
  ] as const
).map(([title, by, amount, start, end, group]) => ({
  id: title,
  title,
  by,
  amount,
  start: `2026-${start}`,
  end: `2026-${end}`,
  group,
}))

export function Example() {
  return (
    <YearInReview
      year={2026}
      items={books}
      noun={["book", "books"]}
      unit={["page", "pages"]}
      groupsLabel="Pages by kind"
      comparison="A stack about 44 cm high, counting 0.1 mm for each sheet. It would reach your knee."
    />
  )
}
