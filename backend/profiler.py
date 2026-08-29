import pandas as pd


def generate_insights(df: pd.DataFrame):
    insights = []

    total_rows = len(df)

    # 1. Dataset overview
    insights.append(
        f"The dataset contains {total_rows:,} rows "
        f"and {len(df.columns)} columns."
    )

    # 2. Missing data
    if total_rows > 0:
        missing_counts = df.isna().sum()

        for column, missing in missing_counts.items():
            if missing > 0:
                percentage = (missing / total_rows) * 100

                if percentage >= 50:
                    insights.append(
                        f"'{column}' has {missing:,} missing values "
                        f"({percentage:.1f}% of responses)."
                    )

                elif percentage >= 10:
                    insights.append(
                        f"'{column}' has a moderate amount of missing data "
                        f"({percentage:.1f}%)."
                    )

    # 3. High-cardinality columns
    for column in df.columns:
        unique_count = df[column].nunique()

        if unique_count > 100:
            insights.append(
                f"'{column}' has {unique_count:,} unique values, "
                f"indicating high response diversity."
            )

    # 4. Duplicate rows
    duplicate_count = int(df.duplicated().sum())

    if duplicate_count == 0:
        insights.append("No duplicate rows were detected.")
    else:
        insights.append(
            f"{duplicate_count:,} duplicate rows were detected."
        )

    return insights