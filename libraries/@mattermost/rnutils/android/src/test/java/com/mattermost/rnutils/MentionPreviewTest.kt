package com.mattermost.rnutils

import android.graphics.Color
import android.graphics.Typeface
import android.text.SpannableString
import android.text.Spanned
import android.text.TextPaint
import android.text.style.CharacterStyle
import android.text.style.StyleSpan
import android.text.style.UnderlineSpan
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class MentionPreviewTest {
    @Test
    fun keepsTypographyAndColorsOnlyTheHandleUnderline() {
        val text = SpannableString("Review this, @reviewer.")
        val start = text.indexOf('@')
        val end = text.length - 1
        val bold = StyleSpan(Typeface.BOLD)
        text.setSpan(bold, start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        text.setSpan(UnderlineSpan(), start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        val ordinary = UnderlineSpan()
        text.setSpan(ordinary, 0, 6, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)

        assertNull(colorMentionUnderline(text, "@someoneElse"))
        val result = requireNotNull(colorMentionUnderline(text, "@reviewer"))
        assertEquals(text.toString(), result.toString())
        assertEquals(start, result.getSpanStart(bold))
        assertEquals(0, result.getSpanStart(ordinary))
        val paint = TextPaint().apply { color = Color.BLACK; density = 2f }
        result.getSpans(start, end, CharacterStyle::class.java).forEach { it.updateDrawState(paint) }
        assertEquals(Color.BLACK, paint.color)
        assertEquals(Color.rgb(0xE9, 0x54, 0x20), paint.underlineColor)
        assertEquals(3f, paint.underlineThickness, 0f)
        assertNull(colorMentionUnderline(result, "@reviewer"))
    }
}
