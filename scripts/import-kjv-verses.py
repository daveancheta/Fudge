import json
import urllib.request
from pathlib import Path


SOURCE = "https://raw.githubusercontent.com/midvash/bible-data/main/versions/en/kjv/kjv.json"
OUTPUT = Path(__file__).resolve().parents[1] / "public" / "data" / "kjv-verses.json"


def main():
    with urllib.request.urlopen(SOURCE, timeout=60) as response:
        bible = json.load(response)

    verses = []
    for book in bible["books"]:
        for chapter in book["chapters"]:
            for verse in chapter["verses"]:
                reference = f"{book['englishName']} {chapter['chapter']}:{verse['number']}"
                verses.append([reference, verse["text"]])

    if len(bible["books"]) != 66 or len(verses) != 31102:
        raise ValueError(f"Unexpected KJV corpus size: {len(bible['books'])} books, {len(verses)} verses")

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(verses, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Saved {len(verses):,} KJV verses to {OUTPUT}")


if __name__ == "__main__":
    main()
