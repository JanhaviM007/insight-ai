from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
import io

from profiler import generate_insights


app = FastAPI(title="InsightAI API")


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "message": "InsightAI backend is running"
    }


@app.post("/api/datasets/upload")
async def upload_dataset(file: UploadFile = File(...)):

    contents = await file.read()

    filename = file.filename.lower()

    # Read CSV
    if filename.endswith(".csv"):
        df = pd.read_csv(io.BytesIO(contents))

    # Read Excel
    elif filename.endswith(".xlsx"):
        df = pd.read_excel(
            io.BytesIO(contents),
            engine="openpyxl"
        )

    else:
        return {
            "error": "Unsupported file format. Please upload CSV or XLSX."
        }

   

    column_info = []

    for column in df.columns:
        column_info.append({
            "name": column,
            "dtype": str(df[column].dtype),
            "missing": int(df[column].isna().sum()),
            "unique": int(df[column].nunique())
        })

   

    total_cells = df.shape[0] * df.shape[1]

    missing_cells = int(
        df.isna().sum().sum()
    )

    completeness = (
        ((total_cells - missing_cells) / total_cells) * 100
        if total_cells > 0
        else 0
    )

    duplicate_rows = int(
        df.duplicated().sum()
    )

    duplicate_rate = (
        (duplicate_rows / len(df)) * 100
        if len(df) > 0
        else 0
    )

    quality_score = max(
        0,
        round(completeness - duplicate_rate, 2)
    )


    numerical_summary = {}

    numeric_df = df.select_dtypes(
        include="number"
    )

    if not numeric_df.empty:
        numerical_summary = (
            numeric_df.describe()
            .round(2)
            .to_dict()
        )



    categorical_summary = {}

    categorical_columns = df.select_dtypes(
        include=["object", "string"]
    ).columns

    for column in categorical_columns:

        # Do not expose email values
        if column.lower() in [
            "email",
            "email address"
        ]:
            continue

        value_counts = df[column].value_counts(
            dropna=False
        ).head(10)

        categorical_summary[column] = {
            str(value): int(count)
            for value, count in value_counts.items()
        }

 

    insights = generate_insights(df)


    return {
        "filename": file.filename,
        "rows": len(df),
        "columns": len(df.columns),
        "duplicate_rows": duplicate_rows,
        "missing_cells": missing_cells,
        "completeness": round(completeness, 2),
        "duplicate_rate": round(duplicate_rate, 2),
        "quality_score": quality_score,
        "column_info": column_info,
        "numerical_summary": numerical_summary,
        "categorical_summary": categorical_summary,
        "insights": insights
    }