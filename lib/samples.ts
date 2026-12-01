import type { LoadedSample } from "./types";

export const SAMPLES: LoadedSample[] = [
  {
    id: "iris",
    name: "Iris Flower",
    description: "Prediksi spesies bunga iris dari ukuran kelopak dan mahkota.",
    file: "/samples/iris.csv",
    target: "species",
    task: "classification",
    icon: "flower",
    rows: "150 baris · 5 kolom",
    features: "klasifikasi",
  },
  {
    id: "titanic",
    name: "Titanic Survivors",
    description: "Prediksi peluang penumpang selamat dari data demografi dan tiket.",
    file: "/samples/titanic.csv",
    target: "survived",
    task: "classification",
    icon: "ship",
    rows: "891 baris · 15 kolom",
    features: "missing value & kategori",
  },
  {
    id: "tips",
    name: "Restaurant Tips",
    description: "Perkiraan besar tip restoran berdasarkan total tagihan dan waktu makan.",
    file: "/samples/tips.csv",
    target: "tip",
    task: "regression",
    icon: "receipt",
    rows: "244 baris · 7 kolom",
    features: "regresi",
  },
];

export const TITANIC_FEATURES = [
  "pclass",
  "sex",
  "age",
  "sibsp",
  "parch",
  "fare",
  "embarked",
];

export const IRIS_FEATURES = [
  "sepal_length",
  "sepal_width",
  "petal_length",
  "petal_width",
];

export const TIPS_FEATURES = ["total_bill", "sex", "smoker", "day", "time", "size"];
