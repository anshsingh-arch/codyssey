from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List
from app.core.security import get_password_hash
from app.services.leaderboard_service import current_week_key, week_window_info


def _build_seed_leaderboard_cohort(active_week_key: str) -> List[Dict[str, Any]]:
    return [
        {
            "user_id": "usr_student_02",
            "username": "maya_lin",
            "full_name": "Maya Lin",
            "avatar_initials": "ML",
            "level": 6,
            "xp": 1420,
            "problems_solved": 18,
            "streak_days": 14,
            "weekly_period_key": active_week_key,
            "weekly_xp": 340,
            "weekly_problems_solved": 5,
        },
        {
            "user_id": "usr_student_03",
            "username": "liam_k",
            "full_name": "Liam Kowalski",
            "avatar_initials": "LK",
            "level": 5,
            "xp": 1150,
            "problems_solved": 14,
            "streak_days": 11,
            "weekly_period_key": active_week_key,
            "weekly_xp": 290,
            "weekly_problems_solved": 4,
        },
        {
            "user_id": "usr_student_05",
            "username": "rohan_k",
            "full_name": "Rohan Kulkarni",
            "avatar_initials": "RK",
            "level": 5,
            "xp": 1060,
            "problems_solved": 12,
            "streak_days": 8,
            "weekly_period_key": active_week_key,
            "weekly_xp": 420,
            "weekly_problems_solved": 6,
        },
        {
            "user_id": "usr_student_01",
            "username": "ansh_dev",
            "full_name": "Ansh Singh",
            "avatar_initials": "AS",
            "level": 4,
            "xp": 890,
            "problems_solved": 2,
            "streak_days": 9,
            "weekly_period_key": active_week_key,
            "weekly_xp": 215,
            "weekly_problems_solved": 3,
        },
        {
            "user_id": "usr_student_06",
            "username": "nadia_o",
            "full_name": "Nadia Okafor",
            "avatar_initials": "NO",
            "level": 4,
            "xp": 780,
            "problems_solved": 10,
            "streak_days": 7,
            "weekly_period_key": active_week_key,
            "weekly_xp": 195,
            "weekly_problems_solved": 3,
        },
        {
            "user_id": "usr_student_04",
            "username": "zara_patel",
            "full_name": "Zara Patel",
            "avatar_initials": "ZP",
            "level": 3,
            "xp": 640,
            "problems_solved": 8,
            "streak_days": 5,
            "weekly_period_key": active_week_key,
            "weekly_xp": 160,
            "weekly_problems_solved": 2,
        },
        {
            "user_id": "usr_student_07",
            "username": "devika_r",
            "full_name": "Devika Rao",
            "avatar_initials": "DR",
            "level": 3,
            "xp": 520,
            "problems_solved": 6,
            "streak_days": 4,
            "weekly_period_key": active_week_key,
            "weekly_xp": 140,
            "weekly_problems_solved": 2,
        },
        {
            "user_id": "usr_student_08",
            "username": "ethan_b",
            "full_name": "Ethan Brooks",
            "avatar_initials": "EB",
            "level": 2,
            "xp": 410,
            "problems_solved": 5,
            "streak_days": 3,
            "weekly_period_key": active_week_key,
            "weekly_xp": 110,
            "weekly_problems_solved": 1,
        },
        {
            "user_id": "usr_student_09",
            "username": "ananya_m",
            "full_name": "Ananya Menon",
            "avatar_initials": "AM",
            "level": 2,
            "xp": 365,
            "problems_solved": 4,
            "streak_days": 4,
            "weekly_period_key": active_week_key,
            "weekly_xp": 95,
            "weekly_problems_solved": 2,
        },
        {
            "user_id": "usr_student_10",
            "username": "kabir_s",
            "full_name": "Kabir Sharma",
            "avatar_initials": "KS",
            "level": 2,
            "xp": 310,
            "problems_solved": 4,
            "streak_days": 3,
            "weekly_period_key": active_week_key,
            "weekly_xp": 80,
            "weekly_problems_solved": 1,
        },
        {
            "user_id": "usr_student_11",
            "username": "sofia_c",
            "full_name": "Sofia Chen",
            "avatar_initials": "SC",
            "level": 2,
            "xp": 265,
            "problems_solved": 3,
            "streak_days": 2,
            "weekly_period_key": active_week_key,
            "weekly_xp": 65,
            "weekly_problems_solved": 1,
        },
        {
            "user_id": "usr_student_12",
            "username": "arjun_n",
            "full_name": "Arjun Nair",
            "avatar_initials": "AN",
            "level": 1,
            "xp": 210,
            "problems_solved": 2,
            "streak_days": 2,
            "weekly_period_key": active_week_key,
            "weekly_xp": 50,
            "weekly_problems_solved": 1,
        },
    ]


def _build_weekly_history_snapshots(now: datetime) -> List[Dict[str, Any]]:
    week1_key, _ = week_window_info(now, weeks_ago=1)
    week2_key, _ = week_window_info(now, weeks_ago=2)
    week3_key, _ = week_window_info(now, weeks_ago=3)
    return [
        {
            "week_key": week1_key,
            "weeks_ago": 1,
            "entries": [
                {"user_id": "usr_student_02", "username": "maya_lin", "full_name": "Maya Lin", "avatar_initials": "ML", "level": 6, "xp": 1080, "weekly_xp": 395, "weekly_problems_solved": 6, "streak_days": 14},
                {"user_id": "usr_student_05", "username": "rohan_k", "full_name": "Rohan Kulkarni", "avatar_initials": "RK", "level": 4, "xp": 640, "weekly_xp": 310, "weekly_problems_solved": 5, "streak_days": 8},
                {"user_id": "usr_student_03", "username": "liam_k", "full_name": "Liam Kowalski", "avatar_initials": "LK", "level": 5, "xp": 860, "weekly_xp": 275, "weekly_problems_solved": 4, "streak_days": 11},
                {"user_id": "usr_student_01", "username": "ansh_dev", "full_name": "Ansh Singh", "avatar_initials": "AS", "level": 4, "xp": 675, "weekly_xp": 230, "weekly_problems_solved": 3, "streak_days": 7},
                {"user_id": "usr_student_06", "username": "nadia_o", "full_name": "Nadia Okafor", "avatar_initials": "NO", "level": 3, "xp": 585, "weekly_xp": 205, "weekly_problems_solved": 3, "streak_days": 6},
                {"user_id": "usr_student_04", "username": "zara_patel", "full_name": "Zara Patel", "avatar_initials": "ZP", "level": 3, "xp": 480, "weekly_xp": 150, "weekly_problems_solved": 2, "streak_days": 5},
            ],
        },
        {
            "week_key": week2_key,
            "weeks_ago": 2,
            "entries": [
                {"user_id": "usr_student_03", "username": "liam_k", "full_name": "Liam Kowalski", "avatar_initials": "LK", "level": 4, "xp": 585, "weekly_xp": 360, "weekly_problems_solved": 5, "streak_days": 9},
                {"user_id": "usr_student_02", "username": "maya_lin", "full_name": "Maya Lin", "avatar_initials": "ML", "level": 5, "xp": 685, "weekly_xp": 325, "weekly_problems_solved": 5, "streak_days": 10},
                {"user_id": "usr_student_06", "username": "nadia_o", "full_name": "Nadia Okafor", "avatar_initials": "NO", "level": 3, "xp": 380, "weekly_xp": 260, "weekly_problems_solved": 4, "streak_days": 5},
                {"user_id": "usr_student_05", "username": "rohan_k", "full_name": "Rohan Kulkarni", "avatar_initials": "RK", "level": 3, "xp": 330, "weekly_xp": 220, "weekly_problems_solved": 3, "streak_days": 5},
                {"user_id": "usr_student_01", "username": "ansh_dev", "full_name": "Ansh Singh", "avatar_initials": "AS", "level": 3, "xp": 445, "weekly_xp": 195, "weekly_problems_solved": 3, "streak_days": 6},
                {"user_id": "usr_student_04", "username": "zara_patel", "full_name": "Zara Patel", "avatar_initials": "ZP", "level": 2, "xp": 330, "weekly_xp": 140, "weekly_problems_solved": 2, "streak_days": 4},
            ],
        },
        {
            "week_key": week3_key,
            "weeks_ago": 3,
            "entries": [
                {"user_id": "usr_student_06", "username": "nadia_o", "full_name": "Nadia Okafor", "avatar_initials": "NO", "level": 2, "xp": 320, "weekly_xp": 320, "weekly_problems_solved": 5, "streak_days": 6},
                {"user_id": "usr_student_02", "username": "maya_lin", "full_name": "Maya Lin", "avatar_initials": "ML", "level": 4, "xp": 360, "weekly_xp": 295, "weekly_problems_solved": 4, "streak_days": 7},
                {"user_id": "usr_student_01", "username": "ansh_dev", "full_name": "Ansh Singh", "avatar_initials": "AS", "level": 3, "xp": 250, "weekly_xp": 250, "weekly_problems_solved": 4, "streak_days": 5},
                {"user_id": "usr_student_03", "username": "liam_k", "full_name": "Liam Kowalski", "avatar_initials": "LK", "level": 3, "xp": 225, "weekly_xp": 225, "weekly_problems_solved": 3, "streak_days": 5},
                {"user_id": "usr_student_04", "username": "zara_patel", "full_name": "Zara Patel", "avatar_initials": "ZP", "level": 2, "xp": 190, "weekly_xp": 190, "weekly_problems_solved": 3, "streak_days": 4},
                {"user_id": "usr_student_07", "username": "devika_r", "full_name": "Devika Rao", "avatar_initials": "DR", "level": 2, "xp": 155, "weekly_xp": 155, "weekly_problems_solved": 2, "streak_days": 3},
            ],
        },
    ]


async def seed_dev_data(db: Any) -> None:
    """Populate development seed data if collections are empty."""
    if await db["coding_problems"].count_documents({}) > 0:
        return

    now = datetime.now(timezone.utc)

    # 1. Seed Users
    users = [
        {
            "id": "usr_student_01",
            "username": "ansh_dev",
            "email": "ansh@codyssey.dev",
            "full_name": "Ansh Singh",
            "avatar_initials": "AS",
            "password_hash": get_password_hash("codyssey123"),
            "role": "student",
            "level": 4,
            "xp": 890,
            "streak_days": 9,
            "created_at": now - timedelta(days=20),
        },
        {
            "id": "usr_student_02",
            "username": "maya_lin",
            "email": "maya@codyssey.dev",
            "full_name": "Maya Lin",
            "avatar_initials": "ML",
            "password_hash": get_password_hash("codyssey123"),
            "role": "student",
            "level": 6,
            "xp": 1420,
            "streak_days": 14,
            "created_at": now - timedelta(days=30),
        },
        {
            "id": "usr_student_03",
            "username": "liam_k",
            "email": "liam@codyssey.dev",
            "full_name": "Liam Kowalski",
            "avatar_initials": "LK",
            "password_hash": get_password_hash("codyssey123"),
            "role": "student",
            "level": 5,
            "xp": 1150,
            "streak_days": 11,
            "created_at": now - timedelta(days=25),
        },
        {
            "id": "usr_student_04",
            "username": "zara_patel",
            "email": "zara@codyssey.dev",
            "full_name": "Zara Patel",
            "avatar_initials": "ZP",
            "password_hash": get_password_hash("codyssey123"),
            "role": "student",
            "level": 3,
            "xp": 640,
            "streak_days": 5,
            "created_at": now - timedelta(days=12),
        },
    ]
    for u in users:
        existing = await db["users"].find_one({"$or": [{"id": u["id"]}, {"email": u["email"]}]})
        if not existing:
            await db["users"].insert_one(u)

    # 2. Seed Leaderboard (overall + current week) & weekly snapshots
    active_week = current_week_key(now)
    await db["leaderboard_entries"].insert_many(_build_seed_leaderboard_cohort(active_week))
    await db["weekly_leaderboard_snapshots"].insert_many(_build_weekly_history_snapshots(now))

    # 3. Seed Coding Problems (using stdin/stdout contract so all 4 languages run cleanly in sandbox)
    problems = [
        {
            "id": "prob_two_sum",
            "number": 1,
            "slug": "two-sum",
            "title": "Two Sum",
            "difficulty": "Easy",
            "topics": ["Arrays", "Hash Maps"],
            "supported_languages": ["python", "javascript", "java", "cpp"],
            "acceptance_rate": 54.2,
            "xp_reward": 50,
            "is_daily_challenge": False,
            "time_limit_ms": 2500,
            "statement": (
                "Given an array of integers `nums` and an integer `target`, return the **0-based indices** "
                "of the two numbers such that they add up to `target`.\n\n"
                "You may assume that each input has **exactly one solution**, and you may not use the same element twice.\n\n"
                "**Input Format (stdin):**\n"
                "- Line 1: Space-separated integers representing `nums`.\n"
                "- Line 2: Integer `target`.\n\n"
                "**Output Format (stdout):**\n"
                "- Two space-separated indices `i j`."
            ),
            "examples": [
                {
                    "input": "2 7 11 15\n9",
                    "output": "0 1",
                    "explanation": "nums[0] + nums[1] == 2 + 7 == 9, so output 0 1.",
                },
                {
                    "input": "3 2 4\n6",
                    "output": "1 2",
                    "explanation": "nums[1] + nums[2] == 2 + 4 == 6.",
                },
            ],
            "constraints": [
                "2 <= nums.length <= 10^4",
                "-10^9 <= nums[i] <= 10^9",
                "-10^9 <= target <= 10^9",
                "Only one valid answer exists.",
            ],
            "hints": [
                "A brute-force nested loop checks all pairs in O(n^2) time.",
                "Store previously seen values and their indices in a hash map to achieve O(n) time.",
            ],
            "editorial": (
                "### Optimal Hash Map Approach — O(n) Time, O(n) Space\n\n"
                "Iterate through `nums` once while maintaining a dictionary `seen` mapping `value -> index`. "
                "For each element `x` at index `i`, compute `complement = target - x`. "
                "If `complement` is already in `seen`, return `seen[complement]` and `i`."
            ),
            "starter_code": {
                "python": (
                    "import sys\n\n"
                    "def solve():\n"
                    "    lines = sys.stdin.read().strip().splitlines()\n"
                    "    nums = list(map(int, lines[0].split()))\n"
                    "    target = int(lines[1])\n"
                    "    seen = {}\n"
                    "    for i, num in enumerate(nums):\n"
                    "        comp = target - num\n"
                    "        if comp in seen:\n"
                    "            print(seen[comp], i)\n"
                    "            return\n"
                    "        seen[num] = i\n\n"
                    "if __name__ == '__main__':\n"
                    "    solve()\n"
                ),
                "javascript": (
                    "const fs = require('fs');\n"
                    "const lines = fs.readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);\n"
                    "const nums = lines[0].trim().split(/\\s+/).map(Number);\n"
                    "const target = Number(lines[1]);\n\n"
                    "const seen = new Map();\n"
                    "for (let i = 0; i < nums.length; i++) {\n"
                    "  const comp = target - nums[i];\n"
                    "  if (seen.has(comp)) {\n"
                    "    console.log(`${seen.get(comp)} ${i}`);\n"
                    "    break;\n"
                    "  }\n"
                    "  seen.set(nums[i], i);\n"
                    "}\n"
                ),
                "java": (
                    "import java.util.*;\n\n"
                    "public class Main {\n"
                    "    public static void main(String[] args) {\n"
                    "        Scanner sc = new Scanner(System.in);\n"
                    "        String[] parts = sc.nextLine().trim().split(\"\\\\s+\");\n"
                    "        int target = Integer.parseInt(sc.nextLine().trim());\n"
                    "        Map<Integer, Integer> seen = new HashMap<>();\n"
                    "        for (int i = 0; i < parts.length; i++) {\n"
                    "            int num = Integer.parseInt(parts[i]);\n"
                    "            int comp = target - num;\n"
                    "            if (seen.containsKey(comp)) {\n"
                    "                System.out.println(seen.get(comp) + \" \" + i);\n"
                    "                return;\n"
                    "            }\n"
                    "            seen.put(num, i);\n"
                    "        }\n"
                    "    }\n"
                    "}\n"
                ),
                "cpp": (
                    "#include <iostream>\n"
                    "#include <sstream>\n"
                    "#include <unordered_map>\n"
                    "#include <vector>\n"
                    "using namespace std;\n\n"
                    "int main() {\n"
                    "    string line;\n"
                    "    getline(cin, line);\n"
                    "    istringstream iss(line);\n"
                    "    vector<int> nums;\n"
                    "    int x;\n"
                    "    while (iss >> x) nums.push_back(x);\n"
                    "    int target;\n"
                    "    cin >> target;\n"
                    "    unordered_map<int, int> seen;\n"
                    "    for (int i = 0; i < (int)nums.size(); i++) {\n"
                    "        int comp = target - nums[i];\n"
                    "        if (seen.count(comp)) {\n"
                    "            cout << seen[comp] << \" \" << i << \"\\n\";\n"
                    "            return 0;\n"
                    "        }\n"
                    "        seen[nums[i]] = i;\n"
                    "    }\n"
                    "    return 0;\n"
                    "}\n"
                ),
            },
            "discussions": [
                {
                    "id": "disc_1",
                    "author": "maya_lin",
                    "title": "Single-pass hash map vs two-pass",
                    "content": "Checking for `target - num` before inserting `num` handles duplicate values like `[3, 3]` cleanly without overwriting.",
                    "upvotes": 14,
                    "created_at": now - timedelta(days=2),
                }
            ],
        },
        {
            "id": "prob_valid_parentheses",
            "number": 2,
            "slug": "valid-parentheses",
            "title": "Valid Parentheses",
            "difficulty": "Easy",
            "topics": ["Strings", "Stacks and Queues"],
            "supported_languages": ["python", "javascript", "java", "cpp"],
            "acceptance_rate": 43.8,
            "xp_reward": 50,
            "is_daily_challenge": False,
            "time_limit_ms": 2500,
            "statement": (
                "Given a string `s` containing just the characters `'('`, `')'`, `'{'`, `'}'`, `'['` and `']'`, "
                "determine if the input string is valid.\n\n"
                "An input string is valid if:\n"
                "1. Open brackets must be closed by the same type of brackets.\n"
                "2. Open brackets must be closed in the correct order.\n\n"
                "Print `true` if valid, otherwise `false`."
            ),
            "examples": [
                {"input": "()[]{}", "output": "true", "explanation": "Each bracket closes in matching order."},
                {"input": "(]", "output": "false", "explanation": "Mismatched bracket types."},
            ],
            "constraints": [
                "1 <= s.length <= 10^4",
                "s consists of parentheses only '()[]{}'.",
            ],
            "hints": [
                "Use a stack to track opening brackets.",
                "When encountering a closing bracket, check if the stack top matches its opening pair.",
            ],
            "editorial": (
                "### Stack Approach — O(n) Time, O(n) Space\n\n"
                "Push opening brackets onto a stack. For each closing bracket, verify the stack is non-empty "
                "and its top element is the corresponding opening bracket. At the end, the stack must be empty."
            ),
            "starter_code": {
                "python": (
                    "import sys\n\n"
                    "def is_valid(s: str) -> bool:\n"
                    "    # Write your solution here\n"
                    "    return False\n\n"
                    "if __name__ == '__main__':\n"
                    "    s = sys.stdin.read().strip()\n"
                    "    print('true' if is_valid(s) else 'false')\n"
                ),
                "javascript": (
                    "const fs = require('fs');\n"
                    "const s = fs.readFileSync(0, 'utf-8').trim();\n"
                    "function isValid(str) {\n"
                    "  // Write your solution here\n"
                    "  return false;\n"
                    "}\n"
                    "console.log(isValid(s) ? 'true' : 'false');\n"
                ),
                "java": (
                    "import java.util.*;\n"
                    "public class Main {\n"
                    "    public static void main(String[] args) {\n"
                    "        Scanner sc = new Scanner(System.in);\n"
                    "        String s = sc.nextLine().trim();\n"
                    "        System.out.println(\"false\");\n"
                    "    }\n"
                    "}\n"
                ),
                "cpp": (
                    "#include <iostream>\n"
                    "#include <string>\n"
                    "using namespace std;\n"
                    "int main() {\n"
                    "    string s;\n"
                    "    cin >> s;\n"
                    "    cout << \"false\\n\";\n"
                    "    return 0;\n"
                    "}\n"
                ),
            },
            "discussions": [],
        },
        {
            "id": "prob_longest_substring",
            "number": 3,
            "slug": "longest-substring-without-repeating",
            "title": "Longest Substring Without Repeating Characters",
            "difficulty": "Medium",
            "topics": ["Strings", "Sliding Window", "Hash Maps"],
            "supported_languages": ["python", "javascript", "java", "cpp"],
            "acceptance_rate": 36.1,
            "xp_reward": 100,
            "is_daily_challenge": True,
            "time_limit_ms": 2500,
            "statement": (
                "Given a string `s`, find the length of the **longest substring** without repeating characters.\n\n"
                "**Input Format:** A single line string `s`.\n"
                "**Output Format:** An integer representing the maximum length."
            ),
            "examples": [
                {"input": "abcabcbb", "output": "3", "explanation": "The answer is 'abc', with length 3."},
                {"input": "bbbbb", "output": "1", "explanation": "The answer is 'b', with length 1."},
            ],
            "constraints": [
                "0 <= s.length <= 5 * 10^4",
                "s consists of English letters, digits, symbols and spaces.",
            ],
            "hints": [
                "Maintain a sliding window `[left, right]` with no duplicate characters.",
                "Store the last seen index of each character to jump `left` forward in O(1).",
            ],
            "editorial": (
                "### Sliding Window + Last-Seen Map — O(n) Time\n\n"
                "Expand `right` across the string. Whenever `s[right]` was seen at index `>= left`, "
                "move `left = last_seen[s[right]] + 1`. Update `max_len = max(max_len, right - left + 1)`."
            ),
            "starter_code": {
                "python": (
                    "import sys\n\n"
                    "def length_of_longest_substring(s: str) -> int:\n"
                    "    # Write your sliding window solution\n"
                    "    return 0\n\n"
                    "if __name__ == '__main__':\n"
                    "    s = sys.stdin.read().rstrip('\\r\\n')\n"
                    "    print(length_of_longest_substring(s))\n"
                ),
                "javascript": (
                    "const fs = require('fs');\n"
                    "const s = fs.readFileSync(0, 'utf-8').replace(/\\r?\\n$/, '');\n"
                    "function solve(str) {\n"
                    "  return 0;\n"
                    "}\n"
                    "console.log(solve(s));\n"
                ),
                "java": (
                    "import java.util.*;\n"
                    "public class Main {\n"
                    "    public static void main(String[] args) {\n"
                    "        Scanner sc = new Scanner(System.in);\n"
                    "        String s = sc.hasNextLine() ? sc.nextLine() : \"\";\n"
                    "        System.out.println(0);\n"
                    "    }\n"
                    "}\n"
                ),
                "cpp": (
                    "#include <iostream>\n"
                    "#include <string>\n"
                    "using namespace std;\n"
                    "int main() {\n"
                    "    string s;\n"
                    "    getline(cin, s);\n"
                    "    cout << 0 << \"\\n\";\n"
                    "    return 0;\n"
                    "}\n"
                ),
            },
            "discussions": [],
        },
        {
            "id": "prob_binary_search",
            "number": 4,
            "slug": "binary-search",
            "title": "Binary Search",
            "difficulty": "Easy",
            "topics": ["Arrays", "Binary Search"],
            "supported_languages": ["python", "javascript", "java", "cpp"],
            "acceptance_rate": 58.7,
            "xp_reward": 50,
            "is_daily_challenge": False,
            "time_limit_ms": 2500,
            "statement": (
                "Given a sorted array of integers `nums` (ascending) and an integer `target`, "
                "write a function to search `target` in `nums`. If `target` exists, print its index; otherwise print `-1`.\n\n"
                "You must write an algorithm with `O(log n)` runtime complexity."
            ),
            "examples": [
                {"input": "-1 0 3 5 9 12\n9", "output": "4", "explanation": "9 exists in nums at index 4."},
                {"input": "-1 0 3 5 9 12\n2", "output": "-1", "explanation": "2 does not exist in nums."},
            ],
            "constraints": [
                "1 <= nums.length <= 10^4",
                "All integers in nums are unique and sorted in ascending order.",
            ],
            "hints": ["Use two pointers `low = 0` and `high = len(nums) - 1` and halve the search space each step."],
            "editorial": "Standard binary search computes `mid = low + (high - low) // 2` and narrows `[low, high]` in O(log n).",
            "starter_code": {
                "python": (
                    "import sys\n"
                    "lines = sys.stdin.read().strip().splitlines()\n"
                    "nums = list(map(int, lines[0].split()))\n"
                    "target = int(lines[1])\n"
                    "# Write binary search\n"
                    "print(-1)\n"
                ),
                "javascript": (
                    "const fs = require('fs');\n"
                    "const lines = fs.readFileSync(0, 'utf-8').trim().split(/\\r?\\n/);\n"
                    "const nums = lines[0].split(/\\s+/).map(Number);\n"
                    "const target = Number(lines[1]);\n"
                    "console.log(-1);\n"
                ),
                "java": (
                    "import java.util.*;\n"
                    "public class Main {\n"
                    "    public static void main(String[] args) {\n"
                    "        System.out.println(-1);\n"
                    "    }\n"
                    "}\n"
                ),
                "cpp": (
                    "#include <iostream>\n"
                    "using namespace std;\n"
                    "int main() { cout << -1 << \"\\n\"; return 0; }\n"
                ),
            },
            "discussions": [],
        },
        {
            "id": "prob_max_subarray",
            "number": 5,
            "slug": "maximum-subarray",
            "title": "Maximum Subarray (Kadane's Algorithm)",
            "difficulty": "Medium",
            "topics": ["Arrays", "Dynamic Programming", "Greedy Algorithms"],
            "supported_languages": ["python", "javascript", "java", "cpp"],
            "acceptance_rate": 51.0,
            "xp_reward": 100,
            "is_daily_challenge": False,
            "time_limit_ms": 2500,
            "statement": (
                "Given an integer array `nums`, find the contiguous subarray with the largest sum, and print its sum."
            ),
            "examples": [
                {"input": "-2 1 -3 4 -1 2 1 -5 4", "output": "6", "explanation": "Subarray [4, -1, 2, 1] has the largest sum 6."},
            ],
            "constraints": ["1 <= nums.length <= 10^5", "-10^4 <= nums[i] <= 10^4"],
            "hints": ["Track `current_sum = max(num, current_sum + num)` at each step."],
            "editorial": "Kadane's algorithm runs in O(n) time and O(1) space by deciding at each index whether to extend or restart.",
            "starter_code": {
                "python": "import sys\nnums = list(map(int, sys.stdin.read().split()))\nprint(0)\n",
                "javascript": "const fs = require('fs');\nconst nums = fs.readFileSync(0, 'utf-8').trim().split(/\\s+/).map(Number);\nconsole.log(0);\n",
                "java": "public class Main { public static void main(String[] args) { System.out.println(0); } }\n",
                "cpp": "#include <iostream>\nint main() { std::cout << 0 << \"\\n\"; return 0; }\n",
            },
            "discussions": [],
        },
        {
            "id": "prob_container_water",
            "number": 6,
            "slug": "container-with-most-water",
            "title": "Container With Most Water",
            "difficulty": "Medium",
            "topics": ["Arrays", "Two Pointers", "Greedy Algorithms"],
            "supported_languages": ["python", "javascript", "java", "cpp"],
            "acceptance_rate": 56.4,
            "xp_reward": 100,
            "is_daily_challenge": False,
            "time_limit_ms": 2500,
            "statement": (
                "Given `n` non-negative integers representing vertical line heights, find two lines that together with "
                "the x-axis form a container that holds the most water. Print the maximum area."
            ),
            "examples": [
                {"input": "1 8 6 2 5 4 8 3 7", "output": "49", "explanation": "Lines at index 1 (8) and 8 (7) give area 7 * 7 = 49."},
            ],
            "constraints": ["2 <= n <= 10^5", "0 <= height[i] <= 10^4"],
            "hints": ["Start with pointers at both ends and move the shorter line inward."],
            "editorial": "Two pointers from `0` and `n-1` guarantee O(n) time because moving the taller wall can never increase area.",
            "starter_code": {
                "python": "import sys\nh = list(map(int, sys.stdin.read().split()))\nprint(0)\n",
                "javascript": "console.log(0);\n",
                "java": "public class Main { public static void main(String[] args) { System.out.println(0); } }\n",
                "cpp": "#include <iostream>\nint main() { std::cout << 0 << \"\\n\"; return 0; }\n",
            },
            "discussions": [],
        },
        {
            "id": "prob_coin_change",
            "number": 7,
            "slug": "coin-change",
            "title": "Coin Change",
            "difficulty": "Medium",
            "topics": ["Dynamic Programming"],
            "supported_languages": ["python", "javascript", "java", "cpp"],
            "acceptance_rate": 44.5,
            "xp_reward": 120,
            "is_daily_challenge": False,
            "time_limit_ms": 2500,
            "statement": (
                "Given an array of coin denominations `coins` (line 1) and an integer `amount` (line 2), "
                "print the fewest number of coins needed to make up that amount, or `-1` if impossible."
            ),
            "examples": [
                {"input": "1 2 5\n11", "output": "3", "explanation": "11 = 5 + 5 + 1."},
            ],
            "constraints": ["1 <= coins.length <= 12", "0 <= amount <= 10^4"],
            "hints": ["Build a 1D DP array `dp[0..amount]` where `dp[x]` is the min coins for `x`."],
            "editorial": "Bottom-up DP computes `dp[a] = min(dp[a], dp[a - c] + 1)` in O(amount * len(coins)).",
            "starter_code": {
                "python": "import sys\nlines = sys.stdin.read().strip().splitlines()\ncoins = list(map(int, lines[0].split()))\namount = int(lines[1])\nprint(-1)\n",
                "javascript": "console.log(-1);\n",
                "java": "public class Main { public static void main(String[] args) { System.out.println(-1); } }\n",
                "cpp": "#include <iostream>\nint main() { std::cout << -1 << \"\\n\"; return 0; }\n",
            },
            "discussions": [],
        },
        {
            "id": "prob_n_queens",
            "number": 8,
            "slug": "n-queens-count",
            "title": "N-Queens Configurations",
            "difficulty": "Hard",
            "topics": ["Backtracking", "Recursion"],
            "supported_languages": ["python", "javascript", "java", "cpp"],
            "acceptance_rate": 38.9,
            "xp_reward": 200,
            "is_daily_challenge": False,
            "time_limit_ms": 3000,
            "statement": (
                "Given an integer `n`, print the total number of distinct solutions to the `n`-queens puzzle "
                "(placing `n` queens on an `n x n` chessboard so no two queens attack each other)."
            ),
            "examples": [
                {"input": "4", "output": "2", "explanation": "There are 2 distinct solutions for n = 4."},
            ],
            "constraints": ["1 <= n <= 11"],
            "hints": ["Use backtracking row by row while tracking occupied columns and diagonals."],
            "editorial": "Track `cols`, `diag1 (r - c)`, and `diag2 (r + c)` sets for O(1) conflict checks during DFS.",
            "starter_code": {
                "python": "import sys\nn = int(sys.stdin.read().strip())\nprint(0)\n",
                "javascript": "console.log(0);\n",
                "java": "public class Main { public static void main(String[] args) { System.out.println(0); } }\n",
                "cpp": "#include <iostream>\nint main() { std::cout << 0 << \"\\n\"; return 0; }\n",
            },
            "discussions": [],
        },
    ]
    await db["coding_problems"].insert_many(problems)

    # 4. Seed Test Cases (sample + hidden)
    test_cases = [
        # Two Sum
        {"id": "tc_ts_1", "problem_id": "prob_two_sum", "input": "2 7 11 15\n9", "expected_output": "0 1", "is_sample": True},
        {"id": "tc_ts_2", "problem_id": "prob_two_sum", "input": "3 2 4\n6", "expected_output": "1 2", "is_sample": True},
        {"id": "tc_ts_3", "problem_id": "prob_two_sum", "input": "3 3\n6", "expected_output": "0 1", "is_sample": False},
        {"id": "tc_ts_4", "problem_id": "prob_two_sum", "input": "-5 10 4 8\n3", "expected_output": "0 3", "is_sample": False},
        # Valid Parentheses
        {"id": "tc_vp_1", "problem_id": "prob_valid_parentheses", "input": "()[]{}", "expected_output": "true", "is_sample": True},
        {"id": "tc_vp_2", "problem_id": "prob_valid_parentheses", "input": "(]", "expected_output": "false", "is_sample": True},
        {"id": "tc_vp_3", "problem_id": "prob_valid_parentheses", "input": "{[()]}", "expected_output": "true", "is_sample": False},
        {"id": "tc_vp_4", "problem_id": "prob_valid_parentheses", "input": "(((", "expected_output": "false", "is_sample": False},
        # Longest Substring
        {"id": "tc_ls_1", "problem_id": "prob_longest_substring", "input": "abcabcbb", "expected_output": "3", "is_sample": True},
        {"id": "tc_ls_2", "problem_id": "prob_longest_substring", "input": "bbbbb", "expected_output": "1", "is_sample": True},
        {"id": "tc_ls_3", "problem_id": "prob_longest_substring", "input": "pwwkew", "expected_output": "3", "is_sample": False},
        # Binary Search
        {"id": "tc_bs_1", "problem_id": "prob_binary_search", "input": "-1 0 3 5 9 12\n9", "expected_output": "4", "is_sample": True},
        {"id": "tc_bs_2", "problem_id": "prob_binary_search", "input": "-1 0 3 5 9 12\n2", "expected_output": "-1", "is_sample": True},
        {"id": "tc_bs_3", "problem_id": "prob_binary_search", "input": "5\n5", "expected_output": "0", "is_sample": False},
        # Max Subarray
        {"id": "tc_ms_1", "problem_id": "prob_max_subarray", "input": "-2 1 -3 4 -1 2 1 -5 4", "expected_output": "6", "is_sample": True},
        {"id": "tc_ms_2", "problem_id": "prob_max_subarray", "input": "5 4 -1 7 8", "expected_output": "23", "is_sample": False},
        # Container With Most Water
        {"id": "tc_cw_1", "problem_id": "prob_container_water", "input": "1 8 6 2 5 4 8 3 7", "expected_output": "49", "is_sample": True},
        {"id": "tc_cw_2", "problem_id": "prob_container_water", "input": "1 1", "expected_output": "1", "is_sample": False},
        # Coin Change
        {"id": "tc_cc_1", "problem_id": "prob_coin_change", "input": "1 2 5\n11", "expected_output": "3", "is_sample": True},
        {"id": "tc_cc_2", "problem_id": "prob_coin_change", "input": "2\n3", "expected_output": "-1", "is_sample": False},
        # N Queens
        {"id": "tc_nq_1", "problem_id": "prob_n_queens", "input": "4", "expected_output": "2", "is_sample": True},
        {"id": "tc_nq_2", "problem_id": "prob_n_queens", "input": "1", "expected_output": "1", "is_sample": False},
    ]
    await db["test_cases"].insert_many(test_cases)

    # 5. Seed User Progress & Initial Submission
    await db["user_progress"].insert_one(
        {
            "user_id": "usr_student_01",
            "solved_problem_ids": ["prob_two_sum", "prob_binary_search"],
            "attempted_problem_ids": ["prob_two_sum", "prob_binary_search", "prob_valid_parentheses"],
            "completed_lab_ids": ["lab_html_1", "lab_css_1", "lab_js_1"],
            "completed_project_ids": ["proj_landing"],
            "xp": 890,
            "level": 4,
            "streak_days": 9,
            "updated_at": now,
        }
    )

    await db["submissions"].insert_many(
        [
            {
                "id": "sub_seed_01",
                "problem_id": "prob_two_sum",
                "problem_title": "Two Sum",
                "user_id": "usr_student_01",
                "language": "python",
                "code": problems[0]["starter_code"]["python"],
                "verdict": "Accepted",
                "passed_count": 4,
                "total_count": 4,
                "execution_time_ms": 28.4,
                "memory_kb": 14200,
                "xp_awarded": 50,
                "compile_error": None,
                "stderr": "",
                "results": [],
                "created_at": now - timedelta(hours=3),
            },
            {
                "id": "sub_seed_02",
                "problem_id": "prob_valid_parentheses",
                "problem_title": "Valid Parentheses",
                "user_id": "usr_student_01",
                "language": "python",
                "code": problems[1]["starter_code"]["python"],
                "verdict": "Wrong Answer",
                "passed_count": 1,
                "total_count": 4,
                "execution_time_ms": 24.1,
                "memory_kb": 13900,
                "xp_awarded": 0,
                "compile_error": None,
                "stderr": "",
                "results": [],
                "created_at": now - timedelta(hours=1),
            },
        ]
    )

    # 6. Seed Achievements
    if await db["achievements"].count_documents({}) == 0:
        await db["achievements"].insert_many(
            [
                {
                    "id": "ach_first_solve",
                    "code": "ach_first_solve",
                    "title": "First Blood",
                    "description": "Solve your first coding challenge in the Arena.",
                    "icon": "trophy",
                    "xp_bonus": 50,
                },
                {
                    "id": "ach_streak_7",
                    "code": "ach_streak_7",
                    "title": "7-Day Momentum",
                    "description": "Maintain a 7-day learning streak across labs.",
                    "icon": "flame",
                    "xp_bonus": 100,
                },
                {
                    "id": "ach_polyglot",
                    "code": "ach_polyglot",
                    "title": "Polyglot Engineer",
                    "description": "Submit accepted solutions in 2+ languages.",
                    "icon": "code",
                    "xp_bonus": 150,
                },
            ]
        )
    if await db["user_achievements"].count_documents({"user_id": "usr_student_01"}) == 0:
        await db["user_achievements"].insert_many(
            [
                {"user_id": "usr_student_01", "achievement_id": "ach_first_solve", "unlocked_at": now - timedelta(days=5)},
                {"user_id": "usr_student_01", "achievement_id": "ach_streak_7", "unlocked_at": now - timedelta(days=2)},
            ]
        )


def _rewrite_campus_terms(value: Any) -> Any:
    """Recursively normalize legacy Knowledge Plaza and AI Classroom terminology in DB records."""
    if isinstance(value, str):
        updated = value.replace("Knowledge Plaza", "Knowledge Campus").replace("knowledge plaza", "Knowledge Campus")
        updated = updated.replace("AI Classroom", "Temple Classroom").replace("ai classroom", "Temple Classroom")
        return updated
    if isinstance(value, list):
        return [_rewrite_campus_terms(item) for item in value]
    if isinstance(value, dict):
        return {k: (v if k == "_id" else _rewrite_campus_terms(v)) for k, v in value.items()}
    return value


async def migrate_campus_terminology(db: Any) -> int:
    """Idempotently migrate persisted DB documents from Knowledge Plaza / AI Classroom to Knowledge Campus / Temple Classroom."""
    migrated = 0
    collections = (
        "achievements",
        "labs",
        "mentor_conversations",
        "mentor_roadmaps",
        "reverse_classroom_kb",
        "reverse_classroom_sessions",
    )
    for name in collections:
        coll = db[name]
        docs = await coll.find({}).to_list(length=500)
        for doc in docs:
            updated = _rewrite_campus_terms(doc)
            if updated != doc:
                key_field = "id" if "id" in doc else ("user_id" if "user_id" in doc else "_id")
                if key_field in doc:
                    patch = {k: v for k, v in updated.items() if k != "_id"}
                    await coll.update_one({key_field: doc[key_field]}, {"$set": patch})
                    migrated += 1
    return migrated


async def ensure_weekly_leaderboard_seed(db: Any) -> None:
    """Idempotently enrich existing databases with weekly XP fields and historical snapshots."""
    now = datetime.now(timezone.utc)
    active_week = current_week_key(now)
    cohort = _build_seed_leaderboard_cohort(active_week)

    for entry in cohort:
        existing = await db["leaderboard_entries"].find_one({"user_id": entry["user_id"]})
        if existing is None:
            await db["leaderboard_entries"].insert_one(entry)
        elif "weekly_xp" not in existing or "weekly_period_key" not in existing:
            await db["leaderboard_entries"].update_one(
                {"user_id": entry["user_id"]},
                {
                    "$set": {
                        "weekly_period_key": active_week,
                        "weekly_xp": entry["weekly_xp"],
                        "weekly_problems_solved": entry["weekly_problems_solved"],
                    }
                },
            )

    if await db["weekly_leaderboard_snapshots"].count_documents({}) == 0:
        await db["weekly_leaderboard_snapshots"].insert_many(
            _build_weekly_history_snapshots(now)
        )
