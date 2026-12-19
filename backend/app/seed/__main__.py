import sys

from app.seed import SeedError, list_stage, seed

if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    try:
        lines = list_stage() if "--list" in sys.argv[1:] else seed()
    except SeedError as e:
        print(f"Seed durdu: {e}", file=sys.stderr)
        sys.exit(1)
    print("\n".join(lines))
