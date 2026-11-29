"""Draw the Tile Planner launcher icon, adaptive icon and splash.

The design matches public/icons/icon.svg: a dark rounded square holding four
tiles, the bottom-right one picked out in the clay accent, with a measuring
rule along the bottom edge. Android needs raster mipmaps for old API levels
and vector drawables for the adaptive icon, so both are produced here.

    python tools/make-android-icons.py
"""

from __future__ import annotations

import os
from pathlib import Path

from PIL import Image, ImageDraw

RES = Path(__file__).resolve().parent.parent / "android" / "app" / "src" / "main" / "res"

INK = (11, 13, 16, 255)  # #0b0d10 the app's near-black
TILE = (36, 42, 52, 255)  # #242a34 the plain tile
CLAY = (227, 155, 61, 255)  # #e39b3d the picked-out tile
RULE = (139, 149, 166, 255)  # #8b95a6 the measuring rule

# Launcher icon sizes in pixels, keyed by the density folder they belong in.
DENSITIES = {
    "mdpi": 48,
    "hdpi": 72,
    "xhdpi": 96,
    "xxhdpi": 144,
    "xxxhdpi": 192,
}


def draw_icon(size: int, round_icon: bool = False) -> Image.Image:
    """The launcher icon at `size` pixels square."""
    scale = size / 512.0
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if round_icon:
        d.ellipse((0, 0, size - 1, size - 1), fill=INK)
    else:
        d.rounded_rectangle((0, 0, size - 1, size - 1), radius=int(112 * scale), fill=INK)

    # Four tiles with the bottom-right one picked out.
    for x in (96, 262):
        for y in (96, 262):
            colour = CLAY if (x, y) == (262, 262) else TILE
            d.rounded_rectangle(
                (
                    int(x * scale),
                    int(y * scale),
                    int((x + 150) * scale),
                    int((y + 150) * scale),
                ),
                radius=int(10 * scale),
                fill=colour,
            )

    # The grout cross, drawn over the floor in the background colour.
    d.rectangle(
        (int(252 * scale), int(84 * scale), int(260 * scale), int(428 * scale)), fill=INK
    )
    d.rectangle(
        (int(84 * scale), int(252 * scale), int(428 * scale), int(260 * scale)), fill=INK
    )

    # A measuring rule along the bottom edge.
    d.rounded_rectangle(
        (int(96 * scale), int(440 * scale), int(412 * scale), int(450 * scale)),
        radius=int(5 * scale),
        fill=RULE,
    )
    for x in (96, 172, 249, 326, 402):
        h = int(34 * scale) if x in (96, 402) else int(24 * scale)
        d.rounded_rectangle(
            (int(x * scale), int(440 * scale), int((x + 10) * scale), int((440 + h) * scale)),
            radius=int(4 * scale),
            fill=RULE,
        )

    return img


def write_mipmaps() -> None:
    for density, size in DENSITIES.items():
        folder = RES / f"mipmap-{density}"
        folder.mkdir(parents=True, exist_ok=True)
        draw_icon(size).save(folder / "ic_launcher.png")
        draw_icon(size, round_icon=True).save(folder / "ic_launcher_round.png")
        # The foreground is drawn on transparency so it can sit on the
        # adaptive icon's own background layer.
        fg = Image.new("RGBA", (size * 3, size * 3), (0, 0, 0, 0))
        fg.paste(draw_icon(size * 3), (0, 0), draw_icon(size * 3))
        fg.save(folder / "ic_launcher_foreground.png")
        print(f"wrote mipmap-{density}")


def draw_mark(size: int) -> Image.Image:
    """The brand mark: the clay square with the tile glyph cut out of it.

    The glyph is the same four squares the web app draws, in the same
    proportions, so the launcher icon and the app's own logo agree.
    """
    scale = size / 24.0
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((0, 0, size - 1, size - 1), radius=int(5 * scale), fill=CLAY)
    side = 7 * scale
    gap = 2 * scale
    for row in range(2):
        for col in range(2):
            x = (5 + col * 9) * scale
            y = (5 + row * 9) * scale
            d.rectangle((x, y, x + side, y + side), fill=INK)
    return img


def write_splash() -> None:
    """A splash that matches the app's dark theme."""
    width, height = 480, 320
    img = Image.new("RGBA", (width, height), INK)
    mark = draw_mark(140)
    img.paste(mark, ((width - 140) // 2, (height - 140) // 2 - 16), mark)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((width // 2 - 70, height // 2 + 64, width // 2 + 70, height // 2 + 74), radius=5, fill=RULE)
    img.save(RES / "drawable" / "splash_logo.png")
    print("wrote drawable/splash_logo.png")

    # The splash is a solid field with the logo centred on it, so it looks
    # the same on every screen size instead of stretching a bitmap.
    layer_list = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<layer-list xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <item android:drawable="@color/splashBackground" />\n'
        "    <item>\n"
        '        <bitmap android:gravity="center" android:src="@drawable/splash_logo" />\n'
        "    </item>\n"
        "</layer-list>\n"
    )
    (RES / "drawable" / "splash.xml").write_text(layer_list, encoding="utf-8")
    print("wrote drawable/splash.xml")

    # The system splash screen takes a square icon and masks it, so the mark
    # gets its own square with nothing around it.
    icon = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    mark = draw_mark(360)
    icon.paste(mark, (76, 76), mark)
    icon.save(RES / "drawable" / "splash_icon.png")
    print("wrote drawable/splash_icon.png")


def _rounded_rect_path(x: float, y: float, w: float, h: float, r: float) -> str:
    """An SVG path for a rounded rectangle."""
    return (
        f"M{x + r},{y}H{x + w - r}A{r},{r} 0 0 1 {x + w},{y + r}"
        f"V{y + h - r}A{r},{r} 0 0 1 {x + w - r},{y + h}H{x + r}"
        f"A{r},{r} 0 0 1 {x},{y + h - r}V{y + r}A{r},{r} 0 0 1 {x + r},{y}Z"
    )


def write_vectors() -> None:
    """The adaptive icon: a dark background layer and a vector foreground.

    The foreground draws the same artwork as public/icons/icon.svg, scaled
    into the adaptive icon's 72x72 safe zone so nothing is clipped by a
    round or squircle mask.
    """
    scale = 72 / 512
    inset = 18

    def place(x: float, y: float) -> tuple[float, float]:
        return inset + x * scale, inset + y * scale

    def rect(x: float, y: float, w: float, h: float, r: float) -> str:
        px, py = place(x, y)
        return _rounded_rect_path(px, py, w * scale, h * scale, r * scale)

    paths = []
    for x in (96, 262):
        for y in (96, 262):
            colour = "#e39b3d" if (x, y) == (262, 262) else "#242a34"
            paths.append(
                f'    <path\n        android:fillColor="{colour}"\n'
                f'        android:pathData="{rect(x, y, 150, 150, 10)}" />'
            )

    # The grout cross, in the background colour so it reads as a joint.
    paths.append(
        '    <path\n        android:fillColor="#0b0d10"\n'
        f'        android:pathData="{rect(252, 84, 8, 344, 0)}" />'
    )
    paths.append(
        '    <path\n        android:fillColor="#0b0d10"\n'
        f'        android:pathData="{rect(84, 252, 344, 8, 0)}" />'
    )

    # The measuring rule and its ticks.
    paths.append(
        '    <path\n        android:fillColor="#8b95a6"\n'
        f'        android:pathData="{rect(96, 440, 316, 10, 5)}" />'
    )
    for x, width, height in ((96, 10, 34), (172, 8, 24), (249, 8, 24), (326, 8, 24), (402, 10, 34)):
        paths.append(
            '    <path\n        android:fillColor="#8b95a6"\n'
            f'        android:pathData="{rect(x, 440, width, height, 4)}" />'
        )

    vector = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<vector xmlns:android="http://schemas.android.com/apk/res/android"\n'
        '    android:width="108dp"\n'
        '    android:height="108dp"\n'
        '    android:viewportHeight="108"\n'
        '    android:viewportWidth="108">\n'
        + "\n".join(paths)
        + "\n</vector>\n"
    )
    (RES / "drawable-v24").mkdir(parents=True, exist_ok=True)
    (RES / "drawable-v24" / "ic_launcher_foreground.xml").write_text(vector, encoding="utf-8")
    print("wrote drawable-v24/ic_launcher_foreground.xml")

    background = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<vector xmlns:android="http://schemas.android.com/apk/res/android"\n'
        '    android:width="108dp"\n'
        '    android:height="108dp"\n'
        '    android:viewportHeight="108"\n'
        '    android:viewportWidth="108">\n'
        '    <path\n        android:fillColor="#0b0d10"\n'
        '        android:pathData="M0,0h108v108h-108z" />\n'
        "</vector>\n"
    )
    (RES / "drawable" / "ic_launcher_background.xml").write_text(background, encoding="utf-8")
    print("wrote drawable/ic_launcher_background.xml")

    (RES / "values" / "ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<resources>\n"
        '    <color name="ic_launcher_background">#0b0d10</color>\n'
        "</resources>\n",
        encoding="utf-8",
    )
    print("wrote values/ic_launcher_background.xml")


if __name__ == "__main__":
    write_mipmaps()
    write_vectors()
    write_splash()
