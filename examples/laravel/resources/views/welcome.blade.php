<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ season()->name }}</title>
    @seasonStyles
</head>
<body>
    <x-season-image name="images/logo" alt="Seasonkit" width="240" height="72" loading="eager" />
    @ifSeason('christmas')
        <p>Seasonal decoration is active.</p>
    @endifSeason
</body>
</html>