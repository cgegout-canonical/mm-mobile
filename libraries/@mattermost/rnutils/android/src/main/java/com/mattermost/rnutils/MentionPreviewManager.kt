package com.mattermost.rnutils

import android.graphics.Color
import android.text.SpannableString
import android.text.Spanned
import android.text.TextPaint
import android.text.style.CharacterStyle
import android.text.style.UnderlineSpan
import android.view.View
import android.view.ViewTreeObserver
import android.view.ViewGroup
import android.widget.TextView
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp
import com.facebook.react.views.view.ReactViewGroup
import com.facebook.react.views.view.ReactViewManager
import java.util.WeakHashMap

/** Android's RN Text supports an underline, but paints it in the foreground color. */
class MentionPreviewManager : ReactViewManager() {
    override fun getName() = "MMMentionPreview"

    override fun createViewInstance(context: ThemedReactContext): ReactViewGroup = MentionPreview(context)

    @ReactProp(name = "handle")
    fun setHandle(view: ReactViewGroup, handle: String?) {
        (view as MentionPreview).updateHandle(handle)
    }
}

private class MentionPreview(context: ThemedReactContext) : ReactViewGroup(context), ViewTreeObserver.OnGlobalLayoutListener {
    private val decorated = WeakHashMap<TextView, CharSequence>()
    private var handle: String? = null

    fun updateHandle(value: String?) {
        if (handle != value) {
            handle = value
            decorated.clear()
            requestLayout()
        }
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        viewTreeObserver.addOnGlobalLayoutListener(this)
    }

    override fun onDetachedFromWindow() {
        viewTreeObserver.removeOnGlobalLayoutListener(this)
        decorated.clear()
        super.onDetachedFromWindow()
    }

    override fun onGlobalLayout() {
        handle?.let { decorate(this, it) }
    }

    private fun decorate(view: View, handle: String) {
        if (view is TextView && decorated[view] !== view.text) {
            val styled = colorMentionUnderline(view.text, handle)
            if (styled != null) {
                view.setText(styled, TextView.BufferType.SPANNABLE)
            }
            decorated[view] = view.text
        } else if (view is ViewGroup) {
            for (i in 0 until view.childCount) decorate(view.getChildAt(i), handle)
        }
    }
}

// Preserve RN's font, accessibility, links and wrapping. Only replace underlined
// @handles in the preview; changing a CharacterStyle does not change font metrics.
internal fun colorMentionUnderline(text: CharSequence, handle: String): SpannableString? {
    if (text !is Spanned) return null
    var result: SpannableString? = null
    for (span in text.getSpans(0, text.length, UnderlineSpan::class.java)) {
        val start = text.getSpanStart(span)
        val end = text.getSpanEnd(span)
        if (end - start != handle.length || !text.regionMatches(start, handle, 0, handle.length)) continue
        val copy = result ?: SpannableString(text).also { result = it }
        copy.removeSpan(span)
        copy.setSpan(object : CharacterStyle() {
            override fun updateDrawState(paint: TextPaint) {
                paint.underlineColor = Color.rgb(0xE9, 0x54, 0x20)
                paint.underlineThickness = 1.5f * paint.density
            }
        }, start, end, text.getSpanFlags(span))
    }
    return result
}
