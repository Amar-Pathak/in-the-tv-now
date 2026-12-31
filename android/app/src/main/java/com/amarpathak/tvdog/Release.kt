package com.amarpathak.tvdog

import java.security.GeneralSecurityException
import java.security.KeyFactory
import java.security.Signature
import java.security.spec.X509EncodedKeySpec
import org.json.JSONException
import org.json.JSONObject

/** What a release says about itself. */
data class Release(
    val version: String,
    val notes: List<String>,
    val size: Long,
    val sha256: String,
) {
    companion object {
        private const val BIGGEST = 200_000_000L
        private val HASH = Regex("[0-9a-f]{64}")

        /**
         * The signed note that comes with every release. Null if anything about it is wrong. The
         * same rules as read in update.js.
         */
        fun read(text: String, key: ByteArray, decode: (String) -> ByteArray): Release? =
            try {
                val note = JSONObject(text)
                val data = note.getString("data")
                val check =
                    Signature.getInstance("SHA256withECDSA").apply {
                        initVerify(
                            KeyFactory.getInstance("EC").generatePublic(X509EncodedKeySpec(key))
                        )
                        update(data.toByteArray())
                    }
                if (!check.verify(decode(note.getString("sign")))) null
                else {
                    val r = JSONObject(data)
                    val file = r.getJSONObject("android")
                    val lines = r.optJSONArray("notes")
                    val notes =
                        (0 until minOf(lines?.length() ?: 0, 3)).mapNotNull {
                            cleanText(lines?.opt(it), 60)
                        }
                    Release(
                            r.getString("version"),
                            notes,
                            file.getLong("size"),
                            file.getString("sha256"),
                        )
                        .takeIf {
                            isVersion(it.version) &&
                                it.size in 1..BIGGEST &&
                                HASH.matches(it.sha256)
                        }
                }
            } catch (e: JSONException) {
                null
            } catch (e: GeneralSecurityException) {
                null
            } catch (e: IllegalArgumentException) {
                null
            }
    }
}
