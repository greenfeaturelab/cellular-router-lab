# SPDX-License-Identifier: MIT

include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-askey-simple
PKG_VERSION:=1.0.0
PKG_RELEASE:=1
PKG_LICENSE:=MIT

include $(INCLUDE_DIR)/package.mk

define Package/luci-app-askey-simple
  SECTION:=luci
  CATEGORY:=LuCI
  SUBMENU:=3. Applications
  TITLE:=Simple Mobile-Style Dashboard for Askey RTL0082VW
  DEPENDS:=+luci-base +rpcd-mod-ucode
  PKGARCH:=all
endef

define Package/luci-app-askey-simple/description
  Modern iOS/Android-style standard settings dashboard for Askey RTL0082VW
  (Quantenna Wi-Fi 6, MDM9635 LTE/Auto-APN, AdBlock-Fast & DoH one-tap,
  connected clients) with an instant Expert Mode toggle.
endef

define Build/Prepare
	mkdir -p $(PKG_BUILD_DIR)
endef

define Build/Configure
endef

define Build/Compile
endef

define Package/luci-app-askey-simple/install
	$(CP) $(CURDIR)/root/* $(1)/
	$(INSTALL_DIR) $(1)/www/luci-static/resources/view/askey-simple
	$(INSTALL_DATA) $(CURDIR)/htdocs/luci-static/resources/view/askey-simple/overview.js \
		$(1)/www/luci-static/resources/view/askey-simple/overview.js
endef

$(eval $(call BuildPackage,luci-app-askey-simple))
