export const PYTHON_MODEL_FACTORY = `def _make_estimator(key, task, n_train, balance, params=None):
    params = dict(params or {})
    if key == "logistic_regression":
        base = {
            "max_iter": 1500,
            "class_weight": "balanced" if balance else None,
        }
        base.update(params)
        return LogisticRegression(random_state=RANDOM_STATE, **base)
    if key == "decision_tree":
        return DecisionTreeClassifier(
            random_state=RANDOM_STATE,
            class_weight="balanced" if balance else None,
            **params,
        )
    if key == "random_forest":
        base = {
            "n_estimators": _rf_estimators(n_train),
            "max_depth": None,
            "min_samples_leaf": 1,
            "class_weight": "balanced" if balance else None,
        }
        base.update(params)
        return RandomForestClassifier(random_state=RANDOM_STATE, n_jobs=1, **base)
    if key == "hist_gradient_boosting":
        base = {
            "max_iter": 180 if n_train <= 20000 else 120,
            "learning_rate": 0.1,
            "max_leaf_nodes": 31,
            "min_samples_leaf": 20 if n_train >= 200 else 5,
        }
        base.update(params)
        return HistGradientBoostingClassifier(random_state=RANDOM_STATE, **base)
    if key == "svm":
        base = {
            "C": 1.0,
            "kernel": "rbf",
            "gamma": "scale",
            "probability": True,
            "class_weight": "balanced" if balance else None,
        }
        base.update(params)
        return SVC(random_state=RANDOM_STATE, **base)
    if key == "knn":
        base = {"n_neighbors": min(5, max(1, n_train - 1))}
        base.update(params)
        return KNeighborsClassifier(**base)
    if key == "naive_bayes":
        return GaussianNB(**params)
    if key == "extra_trees":
        base = {
            "n_estimators": _rf_estimators(n_train),
            "max_depth": None,
            "min_samples_leaf": 1,
            "class_weight": "balanced" if balance else None,
        }
        base.update(params)
        return ExtraTreesClassifier(random_state=RANDOM_STATE, n_jobs=1, **base)
    if key == "linear_regression":
        return LinearRegression(**params)
    if key == "ridge":
        base = {"alpha": 1.0}
        base.update(params)
        return Ridge(**base)
    if key == "lasso":
        base = {"alpha": 0.001, "max_iter": 10000, "selection": "cyclic"}
        base.update(params)
        return Lasso(random_state=RANDOM_STATE, **base)
    if key == "elastic_net":
        base = {"alpha": 0.001, "l1_ratio": 0.5, "max_iter": 10000, "selection": "cyclic"}
        base.update(params)
        return ElasticNet(random_state=RANDOM_STATE, **base)
    if key == "decision_tree_regressor":
        return DecisionTreeRegressor(random_state=RANDOM_STATE, **params)
    if key == "random_forest_regressor":
        base = {
            "n_estimators": _rf_estimators(n_train),
            "max_depth": None,
            "min_samples_leaf": 1,
        }
        base.update(params)
        return RandomForestRegressor(random_state=RANDOM_STATE, n_jobs=1, **base)
    if key == "extra_trees_regressor":
        base = {
            "n_estimators": _rf_estimators(n_train),
            "max_depth": None,
            "min_samples_leaf": 1,
        }
        base.update(params)
        return ExtraTreesRegressor(random_state=RANDOM_STATE, n_jobs=1, **base)
    if key == "hist_gradient_boosting_regressor":
        base = {
            "max_iter": 180 if n_train <= 20000 else 120,
            "learning_rate": 0.1,
            "max_leaf_nodes": 31,
            "min_samples_leaf": 20 if n_train >= 200 else 5,
        }
        base.update(params)
        return HistGradientBoostingRegressor(random_state=RANDOM_STATE, **base)
    if key == "svr":
        base = {"C": 1.0, "kernel": "rbf", "gamma": "scale"}
        base.update(params)
        return SVR(**base)
    if key == "knn_regressor":
        base = {"n_neighbors": min(5, max(1, n_train - 1))}
        base.update(params)
        return KNeighborsRegressor(**base)
    # Additional scikit-learn estimators: broader coverage for tabular tasks.
    if key == "dummy_classifier":
        return DummyClassifier(**params)
    if key == "bernoulli_nb":
        return BernoulliNB(**params)
    if key == "multinomial_nb":
        return MultinomialNB(**params)
    if key == "complement_nb":
        return ComplementNB(**params)
    if key == "lda":
        return LinearDiscriminantAnalysis(**params)
    if key == "qda":
        base = {"reg_param": 0.01}
        base.update(params)
        return QuadraticDiscriminantAnalysis(**base)
    if key == "ridge_classifier":
        base = {"class_weight": "balanced" if balance else None}
        base.update(params)
        return RidgeClassifier(**base)
    if key == "ridge_classifier_cv":
        base = {"class_weight": "balanced" if balance else None}
        base.update(params)
        return RidgeClassifierCV(**base)
    if key == "logistic_regression_cv":
        base = {"max_iter": 1500, "class_weight": "balanced" if balance else None}
        base.update(params)
        return LogisticRegressionCV(random_state=RANDOM_STATE, **base)
    if key == "sgd_classifier":
        base = {
            "loss": "log_loss",
            "max_iter": 1500,
            "tol": 1e-3,
            "class_weight": "balanced" if balance else None,
        }
        base.update(params)
        return SGDClassifier(random_state=RANDOM_STATE, **base)
    if key == "perceptron":
        base = {"max_iter": 1500, "class_weight": "balanced" if balance else None}
        base.update(params)
        return Perceptron(random_state=RANDOM_STATE, **base)
    if key == "passive_aggressive_classifier":
        base = {"max_iter": 1500, "class_weight": "balanced" if balance else None}
        base.update(params)
        return PassiveAggressiveClassifier(random_state=RANDOM_STATE, **base)
    if key == "linear_svc":
        base = {"C": 1.0, "max_iter": 5000, "class_weight": "balanced" if balance else None}
        base.update(params)
        return LinearSVC(random_state=RANDOM_STATE, **base)
    if key == "nu_svc":
        base = {
            "nu": 0.5,
            "kernel": "rbf",
            "gamma": "scale",
            "probability": True,
            "class_weight": "balanced" if balance else None,
        }
        base.update(params)
        return NuSVC(random_state=RANDOM_STATE, **base)
    if key == "nearest_centroid":
        return NearestCentroid(**params)
    if key == "radius_neighbors_classifier":
        base = {"radius": 1.0, "outlier_label": None}
        base.update(params)
        return RadiusNeighborsClassifier(**base)
    if key == "gaussian_process_classifier":
        base = {"n_restarts_optimizer": 0}
        base.update(params)
        return GaussianProcessClassifier(random_state=RANDOM_STATE, **base)
    if key == "mlp_classifier":
        base = {
            "hidden_layer_sizes": (64, 32),
            "max_iter": 500,
            "early_stopping": True,
        }
        base.update(params)
        return MLPClassifier(random_state=RANDOM_STATE, **base)
    if key == "extra_tree_classifier":
        base = {"class_weight": "balanced" if balance else None}
        base.update(params)
        return ExtraTreeClassifier(random_state=RANDOM_STATE, **base)
    if key == "gradient_boosting_classifier":
        base = {"n_estimators": 120, "learning_rate": 0.1}
        base.update(params)
        return GradientBoostingClassifier(random_state=RANDOM_STATE, **base)
    if key == "adaboost_classifier":
        base = {"n_estimators": 120, "learning_rate": 0.8}
        base.update(params)
        return AdaBoostClassifier(random_state=RANDOM_STATE, **base)
    if key == "bagging_classifier":
        base = {"n_estimators": 80}
        base.update(params)
        return BaggingClassifier(random_state=RANDOM_STATE, n_jobs=1, **base)
    if key == "voting_classifier":
        estimators = [
            ("lr", LogisticRegression(max_iter=1500, random_state=RANDOM_STATE)),
            ("dt", DecisionTreeClassifier(random_state=RANDOM_STATE)),
            ("rf", RandomForestClassifier(n_estimators=80, random_state=RANDOM_STATE, n_jobs=1)),
        ]
        return VotingClassifier(estimators=estimators, voting="soft", n_jobs=1, **params)
    if key == "stacking_classifier":
        estimators = [
            ("lr", LogisticRegression(max_iter=1500, random_state=RANDOM_STATE)),
            ("dt", DecisionTreeClassifier(random_state=RANDOM_STATE)),
            ("rf", RandomForestClassifier(n_estimators=80, random_state=RANDOM_STATE, n_jobs=1)),
        ]
        return StackingClassifier(
            estimators=estimators,
            final_estimator=LogisticRegression(max_iter=1500, random_state=RANDOM_STATE),
            n_jobs=1,
            **params,
        )
    if key == "one_vs_rest":
        return OneVsRestClassifier(
            LogisticRegression(max_iter=1500, random_state=RANDOM_STATE),
            n_jobs=1,
            **params,
        )
    if key == "one_vs_one":
        return OneVsOneClassifier(LogisticRegression(max_iter=1500, random_state=RANDOM_STATE), n_jobs=1, **params)
    if key == "output_code":
        return OutputCodeClassifier(LogisticRegression(max_iter=1500, random_state=RANDOM_STATE), n_jobs=1, **params)
    if key == "calibrated_classifier_cv":
        return CalibratedClassifierCV(LogisticRegression(max_iter=1500, random_state=RANDOM_STATE), **params)
    if key == "self_training":
        return SelfTrainingClassifier(LogisticRegression(max_iter=1500, random_state=RANDOM_STATE), **params)
    if key == "label_propagation":
        return LabelPropagation(**params)
    if key == "label_spreading":
        return LabelSpreading(**params)

    if key == "dummy_regressor":
        return DummyRegressor(**params)
    if key == "ridge_cv":
        return RidgeCV(**params)
    if key == "lasso_cv":
        base = {"max_iter": 10000}
        base.update(params)
        return LassoCV(random_state=RANDOM_STATE, **base)
    if key == "lasso_lars":
        base = {"max_iter": 10000}
        base.update(params)
        return LassoLars(**base)
    if key == "lasso_lars_cv":
        base = {"max_iter": 10000}
        base.update(params)
        return LassoLarsCV(**base)
    if key == "lasso_lars_ic":
        base = {"max_iter": 10000}
        base.update(params)
        return LassoLarsIC(**base)
    if key == "elastic_net_cv":
        base = {"max_iter": 10000}
        base.update(params)
        return ElasticNetCV(random_state=RANDOM_STATE, **base)
    if key == "lars":
        base = {"n_nonzero_coefs": 500}
        base.update(params)
        return Lars(**base)
    if key == "lars_cv":
        return LarsCV(**params)
    if key == "orthogonal_matching_pursuit":
        return OrthogonalMatchingPursuit(**params)
    if key == "orthogonal_matching_pursuit_cv":
        return OrthogonalMatchingPursuitCV(**params)
    if key == "bayesian_ridge":
        return BayesianRidge(**params)
    if key == "ard":
        return ARDRegression(**params)
    if key == "huber":
        base = {"max_iter": 1000}
        base.update(params)
        return HuberRegressor(**base)
    if key == "ransac":
        base = {"max_trials": 100}
        base.update(params)
        return RANSACRegressor(random_state=RANDOM_STATE, **base)
    if key == "theil_sen":
        base = {"max_subpopulation": 1000}
        base.update(params)
        return TheilSenRegressor(random_state=RANDOM_STATE, **base)
    if key == "passive_aggressive_regressor":
        base = {"max_iter": 1500}
        base.update(params)
        return PassiveAggressiveRegressor(random_state=RANDOM_STATE, **base)
    if key == "sgd_regressor":
        base = {"max_iter": 1500, "tol": 1e-3}
        base.update(params)
        return SGDRegressor(random_state=RANDOM_STATE, **base)
    if key == "poisson_regression":
        base = {"max_iter": 1000}
        base.update(params)
        return PoissonRegressor(**base)
    if key == "gamma_regression":
        base = {"max_iter": 1000}
        base.update(params)
        return GammaRegressor(**base)
    if key == "tweedie":
        base = {"max_iter": 1000, "power": 1.5}
        base.update(params)
        return TweedieRegressor(**base)
    if key == "quantile":
        base = {"quantile": 0.5, "solver": "highs"}
        base.update(params)
        return QuantileRegressor(**base)
    if key == "kernel_ridge":
        return KernelRidge(**params)
    if key == "nu_svr":
        base = {"C": 1.0, "nu": 0.5, "kernel": "rbf", "gamma": "scale"}
        base.update(params)
        return NuSVR(**base)
    if key == "linear_svr":
        base = {"C": 1.0, "max_iter": 5000}
        base.update(params)
        return LinearSVR(random_state=RANDOM_STATE, **base)
    if key == "extra_tree_regressor":
        return ExtraTreeRegressor(random_state=RANDOM_STATE, **params)
    if key == "gradient_boosting_regressor":
        base = {"n_estimators": 120, "learning_rate": 0.1}
        base.update(params)
        return GradientBoostingRegressor(random_state=RANDOM_STATE, **base)
    if key == "adaboost_regressor":
        base = {"n_estimators": 120, "learning_rate": 0.8}
        base.update(params)
        return AdaBoostRegressor(random_state=RANDOM_STATE, **base)
    if key == "bagging_regressor":
        base = {"n_estimators": 80}
        base.update(params)
        return BaggingRegressor(random_state=RANDOM_STATE, n_jobs=1, **base)
    if key == "voting_regressor":
        estimators = [
            ("linear", LinearRegression()),
            ("ridge", Ridge()),
            ("rf", RandomForestRegressor(n_estimators=80, random_state=RANDOM_STATE, n_jobs=1)),
        ]
        return VotingRegressor(estimators=estimators, n_jobs=1, **params)
    if key == "stacking_regressor":
        estimators = [
            ("linear", LinearRegression()),
            ("ridge", Ridge()),
            ("rf", RandomForestRegressor(n_estimators=80, random_state=RANDOM_STATE, n_jobs=1)),
        ]
        return StackingRegressor(estimators=estimators, final_estimator=Ridge(), n_jobs=1, **params)
    if key == "gaussian_process_regressor":
        base = {"normalize_y": True}
        base.update(params)
        return GaussianProcessRegressor(random_state=RANDOM_STATE, **base)
    if key == "mlp_regressor":
        base = {"hidden_layer_sizes": (64, 32), "max_iter": 500, "early_stopping": True}
        base.update(params)
        return MLPRegressor(random_state=RANDOM_STATE, **base)
    if key == "radius_neighbors_regressor":
        base = {"radius": 10.0}
        base.update(params)
        return RadiusNeighborsRegressor(**base)
    if key == "cca":
        base = {"n_components": 1, "max_iter": 500}
        base.update(params)
        return CCA(**base)
    if key == "pls_regression":
        base = {"n_components": 2, "max_iter": 500}
        base.update(params)
        return PLSRegression(**base)
    raise ValueError(f"Algoritma tidak dikenal: {key}")`;
