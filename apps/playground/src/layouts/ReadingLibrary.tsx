import { AppBar, Button, Icon, type IconName, Sidebar } from "@liquidify/react"
import { type CSSProperties, useRef, useState } from "react"
import { BarSearchField } from "./BarSearchField"
import { ExpandableBarActions } from "./ExpandableBarActions"
import { NavigationSplitView, type NavigationSplitViewProps } from "./NavigationSplitView"
import "./reading-library.css"

const books = [
  {
    title: "The art of noticing",
    author: "Elena Rivers",
    category: "Essays",
    color: "#73556b",
    mark: "01",
    progress: 64,
  },
  {
    title: "A quieter kind of life",
    author: "James Hollis",
    category: "Living",
    color: "#526c5b",
    mark: "02",
    progress: 28,
  },
  { title: "Ways of seeing", author: "Clara West", category: "Design", color: "#9b563c", mark: "03", progress: 0 },
  { title: "Between places", author: "Oliver Park", category: "Travel", color: "#4c687e", mark: "04", progress: 0 },
  { title: "The shape of a day", author: "Nora Ellis", category: "Essays", color: "#9b793d", mark: "05", progress: 0 },
  { title: "On common ground", author: "Leo Martin", category: "Nature", color: "#5b6861", mark: "06", progress: 0 },
  { title: "Small observations", author: "Ada Bennett", category: "Design", color: "#715975", mark: "07", progress: 0 },
  { title: "An open window", author: "Samuel Reed", category: "Living", color: "#547c80", mark: "08", progress: 0 },
  { title: "Far from the city", author: "Isabel Gray", category: "Travel", color: "#8e6257", mark: "09", progress: 0 },
  {
    title: "A field of possibilities",
    author: "Theo Lane",
    category: "Nature",
    color: "#66724d",
    mark: "10",
    progress: 0,
  },
  {
    title: "Everything in its time",
    author: "Lena Moore",
    category: "Essays",
    color: "#766b8b",
    mark: "11",
    progress: 0,
  },
  {
    title: "Notes on belonging",
    author: "Elliot Brooks",
    category: "Living",
    color: "#927649",
    mark: "12",
    progress: 0,
  },
]
const destinations: { label: string; icon: IconName }[] = [
  { label: "Library", icon: "book-closed" },
  { label: "Reading", icon: "doc-text" },
  { label: "Saved", icon: "bookmark" },
]

/** Fictional content makes navigation, search, saving, and reading real in the layout demo. */
export function ReadingLibrary({
  scrollBehavior = "minimize",
  onScrollHide,
  onScrollShow,
  onScrollStateChange,
  minimize,
  visualDebug = false,
  sidebarTitle = "Library",
  separation = "regular",
  gap = "compact",
  bottomBar,
  showSidebar = true,
  bothBars = false,
  morphingActions = false,
}: Pick<
  NavigationSplitViewProps,
  | "scrollBehavior"
  | "onScrollHide"
  | "onScrollShow"
  | "onScrollStateChange"
  | "minimize"
  | "visualDebug"
  | "sidebarTitle"
  | "separation"
  | "gap"
  | "bottomBar"
  | "showSidebar"
> & { bothBars?: boolean; morphingActions?: boolean }) {
  const [openBar, setOpenBar] = useState<"top" | "bottom" | null>(null)
  const [destination, setDestination] = useState("Library")
  const [selected, setSelected] = useState<(typeof books)[number] | null>(null)
  const [saved, setSaved] = useState<string[]>(() => books.slice(1, 3).map((book) => book.title))
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [reversed, setReversed] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const resetScroll = () => contentRef.current?.closest("main")?.scrollTo({ top: 0 })
  const navigate = (value: string | null) => {
    if (value === null) return
    setOpenBar(null)
    setDestination(value)
    setSelected(null)
    setQuery("")
    resetScroll()
  }
  const visibleBooks = books.filter(
    (book) =>
      (destination !== "Reading" || book.progress > 0) &&
      (destination !== "Saved" || saved.includes(book.title)) &&
      `${book.title} ${book.author} ${book.category}`.toLowerCase().includes(query.toLowerCase()),
  )
  if (reversed) visibleBooks.reverse()
  const title = selected ? "Reading" : destination
  const navigation = (
    <nav className="lq-adaptive-destinations" aria-label="Primary">
      {destinations.map(({ label, icon }) => (
        <Button
          aria-label={label}
          key={label}
          variant={destination === label ? "borderedProminent" : "plain"}
          leadingIcon={<Icon name={icon} />}
          aria-current={destination === label ? "page" : undefined}
          onClick={() => navigate(label)}
        >
          {label}
        </Button>
      ))}
    </nav>
  )

  return (
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      appName="Library"
      sidebarProps={{ "aria-label": "App sidebar" }}
      sidebarTitle={sidebarTitle}
      separation={separation}
      gap={gap}
      showSidebar={showSidebar}
      bottomBar={
        bottomBar ??
        (bothBars
          ? {
              props: { "aria-label": "Bottom bar" },
              start: (
                <nav aria-label="Library destinations">
                  <AppBar.MinimizableRegion
                    expandLabel="Expand destinations"
                    compactLabel={destination}
                    compactIcon={
                      <Icon name={destinations.find((item) => item.label === destination)?.icon ?? "book-closed"} />
                    }
                    items={destinations.map(({ label, icon }) => ({
                      id: label,
                      content: (
                        <Button
                          key={label}
                          variant={destination === label ? "borderedProminent" : "glass"}
                          leadingIcon={<Icon name={icon} />}
                          aria-label={label}
                          aria-current={destination === label ? "page" : undefined}
                          onClick={() => navigate(label)}
                        />
                      ),
                    }))}
                  />
                </nav>
              ),
              center: !selected ? (
                <AppBar.MinimizableRegion
                  grow
                  expandLabel="Expand search"
                  compactIcon={<Icon name="search" />}
                  items={[
                    {
                      id: "search",
                      content: (
                        <BarSearchField
                          variant="prominent"
                          aria-label="Search library from bottom bar"
                          placeholder="Title, author, or category"
                          value={query}
                          onChange={(value) => {
                            setQuery(value)
                            resetScroll()
                          }}
                        />
                      ),
                    },
                  ]}
                />
              ) : null,
              end: morphingActions ? (
                <ExpandableBarActions
                  label="Bottom bar actions"
                  side="top"
                  open={openBar === "bottom"}
                  onOpenChange={(open) => setOpenBar(open ? "bottom" : null)}
                  items={[
                    { id: "saved", label: "Show saved books", icon: "bookmark", onClick: () => navigate("Saved") },
                    {
                      id: "done",
                      label: "Done",
                      icon: "checkmark",
                      onClick: () => {
                        setSelected(null)
                        setQuery("")
                        setSearchOpen(false)
                        resetScroll()
                      },
                    },
                  ]}
                />
              ) : (
                <Button
                  aria-label="Done"
                  variant="glass"
                  onClick={() => {
                    setSelected(null)
                    setQuery("")
                    setSearchOpen(false)
                    resetScroll()
                  }}
                >
                  Done
                </Button>
              ),
            }
          : undefined)
      }
      minimize={{
        navigation: {
          label: destination,
          icon: <Icon name={destinations.find((item) => item.label === destination)?.icon ?? "book-closed"} />,
        },
        disabled: searchOpen,
        resetKey: `${destination}:${selected?.title ?? "collection"}`,
        ...minimize,
        ...(openBar !== null ? { disabled: true } : {}),
      }}
      title={title}
      scrollBehavior={scrollBehavior}
      onScrollHide={onScrollHide}
      onScrollShow={onScrollShow}
      onScrollStateChange={onScrollStateChange}
      visualDebug={visualDebug}
      sidebar={
        <Sidebar aria-label="Library sidebar" value={destination} onChange={navigate}>
          {destinations.map(({ label, icon }) => (
            <Sidebar.Item aria-label={label} key={label} value={label} icon={<Icon name={icon} />}>
              {label}
            </Sidebar.Item>
          ))}
          <Sidebar.Footer>
            <strong>A little time for yourself.</strong>
            <br />
            Your next chapter is waiting.
          </Sidebar.Footer>
        </Sidebar>
      }
      topBar={{
        props: { "aria-label": "Top bar" },
        start: selected ? undefined : null,
        center:
          searchOpen && !selected ? (
            <BarSearchField
              ref={searchRef}
              variant="prominent"
              aria-label="Search library"
              placeholder="Title, author, or category"
              value={query}
              onChange={setQuery}
            />
          ) : undefined,
        shouldGrow: true,
      }}
      navigation={navigation}
      leading={
        selected ? (
          <Button
            variant="glass"
            leadingIcon={<Icon name="chevron-left" />}
            aria-label="Back to library"
            onClick={() => {
              setSelected(null)
              resetScroll()
            }}
          />
        ) : null
      }
      actions={
        morphingActions ? (
          <ExpandableBarActions
            label="Top bar actions"
            side="bottom"
            open={openBar === "top"}
            onOpenChange={(open) => setOpenBar(open ? "top" : null)}
            items={
              selected
                ? [
                    {
                      id: "save",
                      label: saved.includes(selected.title) ? "Remove from saved" : "Save book",
                      icon: "bookmark",
                      pressed: saved.includes(selected.title),
                      onClick: () =>
                        setSaved((current) =>
                          current.includes(selected.title)
                            ? current.filter((name) => name !== selected.title)
                            : [...current, selected.title],
                        ),
                    },
                    {
                      id: "back",
                      label: "Back to library",
                      icon: "chevron-left",
                      onClick: () => {
                        setSelected(null)
                        resetScroll()
                      },
                    },
                  ]
                : [
                    {
                      id: "search",
                      label: "Search books",
                      icon: "search",
                      pressed: searchOpen,
                      onClick: () => {
                        setSearchOpen(!searchOpen)
                        resetScroll()
                        if (!searchOpen) requestAnimationFrame(() => searchRef.current?.focus())
                      },
                    },
                    {
                      id: "sort",
                      label: "Reverse book order",
                      icon: "chevron-up-down",
                      pressed: reversed,
                      onClick: () => setReversed((value) => !value),
                    },
                  ]
            }
          />
        ) : selected ? (
          <Button
            variant="glass"
            leadingIcon={<Icon name="bookmark" />}
            aria-label={saved.includes(selected.title) ? "Remove from saved" : "Save book"}
            aria-pressed={saved.includes(selected.title)}
            onClick={() =>
              setSaved(
                saved.includes(selected.title)
                  ? saved.filter((name) => name !== selected.title)
                  : [...saved, selected.title],
              )
            }
          />
        ) : (
          <AppBar.MinimizableRegion
            expandLabel="Expand actions"
            compactIcon={<Icon name="square-grid-2x2" />}
            items={[
              {
                id: "search",
                content: (
                  <Button
                    variant="glass"
                    leadingIcon={<Icon name="search" />}
                    aria-label="Search books"
                    aria-expanded={searchOpen}
                    onClick={() => {
                      setSearchOpen(!searchOpen)
                      resetScroll()
                      if (!searchOpen) requestAnimationFrame(() => searchRef.current?.focus())
                    }}
                  />
                ),
              },
              {
                id: "sort",
                content: (
                  <Button
                    variant="glass"
                    leadingIcon={<Icon name="chevron-up-down" />}
                    aria-label="Reverse book order"
                    aria-pressed={reversed}
                    onClick={() => setReversed(!reversed)}
                  />
                ),
              },
            ]}
          />
        )
      }
    >
      <div ref={contentRef} className="lq-reading-page">
        {selected ? (
          <article className="lq-reading-article">
            <p className="lq-reading-eyebrow">{selected.category} · A preview</p>
            <h1>{selected.title}</h1>
            <p className="lq-reading-author">By {selected.author}</p>
            <div
              className="lq-reading-cover lq-reading-cover-feature"
              style={{ "--cover": selected.color } as CSSProperties}
              aria-hidden="true"
            >
              <span>{selected.title}</span>
              <i /> <small>THE LIBRARY EDITIONS</small>
            </div>
            <h2>A moment to pay attention</h2>
            {[
              "Some days begin before we have quite arrived in them. There are things to answer, places to be, and a familiar feeling that the next moment is already waiting. Yet there is something to be found in the space we usually hurry past.",
              "A patch of sunlight moves across the table. Someone has left a book open beside a cup. Outside, the world is carrying on with its ordinary work. None of this asks anything of us, except perhaps that we notice.",
              "Attention is a practice of returning. We return to a sentence, a conversation, a place we thought we knew. Each time, something has changed. Sometimes the change is simply in the way we are looking.",
              "There is no perfect method for this. Begin with what is close: the texture of a familiar object, the rhythm of your street, the small pause before you speak. Let one thing become clear before reaching for another.",
              "Over time, these moments gather. They make a life feel less like a collection of things to finish and more like a place to inhabit. The ordinary becomes interesting again, not because it has changed, but because we have stayed long enough to see it.",
            ].map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <p className="lq-reading-note">Fictional excerpt created for this layout demonstration.</p>
          </article>
        ) : (
          <>
            <div className="lq-reading-heading">
              <p className="lq-reading-eyebrow">A SPACE FOR GOOD STORIES</p>
              <h1>
                {destination === "Reading"
                  ? "Keep turning pages."
                  : destination === "Saved"
                    ? "For another day."
                    : "Make room for a good book."}
              </h1>
              <p>
                {destination === "Library"
                  ? "A few favorites. A new perspective. Something just for you."
                  : destination === "Reading"
                    ? "Pick up right where you left off."
                    : "The stories you want to come back to."}
              </p>
            </div>
            <section aria-labelledby="lq-reading-section-title">
              <div className="lq-reading-section-heading">
                <h2 id="lq-reading-section-title">
                  {destination === "Library"
                    ? "Your collection"
                    : destination === "Saved"
                      ? "Saved books"
                      : "In progress"}
                </h2>
                <span aria-live="polite">{visibleBooks.length} books</span>
              </div>
              <div className="lq-reading-grid">
                {visibleBooks.map((book) => (
                  <div key={book.title} className="lq-reading-book">
                    <span className="lq-reading-cover" style={{ "--cover": book.color } as CSSProperties}>
                      <small>THE LIBRARY EDITIONS · {book.mark}</small>
                      <span>{book.title}</span>
                      <i aria-hidden="true" />
                      <small>{book.author}</small>
                    </span>
                    <div className="lq-reading-book-title">
                      <Button
                        variant="plain"
                        aria-label={`Read ${book.title} by ${book.author}`}
                        onClick={() => {
                          setSelected(book)
                          setOpenBar(null)
                          resetScroll()
                        }}
                      >
                        Read book
                      </Button>
                    </div>
                    <span className="lq-reading-book-author">{book.author}</span>
                    {book.progress > 0 && (
                      <span className="lq-reading-progress">
                        <span style={{ width: `${book.progress}%` }} />
                        <span className="lq-reading-progress-label">{book.progress}% read</span>
                      </span>
                    )}
                  </div>
                ))}
              </div>
              {visibleBooks.length === 0 && (
                <p className="lq-reading-empty">
                  {query
                    ? "No books match your search. Try another title or author."
                    : "Save a book while reading to find it here."}
                </p>
              )}
            </section>
            <footer className="lq-reading-end">A whole world, one page at a time.</footer>
          </>
        )}
      </div>
    </NavigationSplitView>
  )
}
