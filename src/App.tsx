  const checkOnboarding = async () => {
    try {
      // Check for default profile (created during DB setup)
      const profile = await getProfile("default");
      setIsOnboarded(!!profile);
    } catch (error) {
      setIsOnboarded(false);
    }
    setIsLoading(false);
  };