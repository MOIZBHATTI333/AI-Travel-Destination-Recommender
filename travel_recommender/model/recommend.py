import sys
import json
import os
import pandas as pd

# 1) Load the dataset
csv_path = os.path.join(os.path.dirname(__file__), '..', 'model', 'destinations.csv')
df = pd.read_csv(csv_path)
df.drop(columns=["ID"], errors="ignore", inplace=True)

# 2) Read user input JSON
user_input = json.loads(sys.stdin.read())

# 3) Define the rule-based scoring function
def match_score(dest, user):
    score = 0

    # Exact matches on categorical attributes
    for attr in ["Month", "Temperature", "Landscape", "Transport", "Accommodation"]:
        if dest[attr] == user[attr]:
            score += 1

    # Activities: +1 per matching activity
    dest_acts = {a.strip().lower() for a in dest["Activities"].split(",")}
    user_acts = {a.strip().lower() for a in user["Activities"]}
    score += len(dest_acts & user_acts)

    # Numeric proximity rules
    #   Cost within ±20k gives +1, Days within ±2 gives +1, Nights within ±2 gives +1
    if abs(dest["Cost"] - user["Cost"]) <= 20000:
        score += 1
    if abs(dest["Days"] - user["Days"]) <= 2:
        score += 1
    if abs(dest["Nights"] - user["Nights"]) <= 2:
        score += 1

    return score

# 4) Apply to every destination
df["Score"] = df.apply(lambda row: match_score(row, user_input), axis=1)

# 5) Sort by descending score and pick top 3
top3 = (
    df
    .sort_values(by="Score", ascending=False)
    .head(3)
    ["Destination"]
    .tolist()
)

# 6) Output recommendations
print(json.dumps(top3))
