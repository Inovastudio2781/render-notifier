/**************************************************************************************************
 * ADOBE SYSTEMS INCORPORATED
 * Copyright 2013 Adobe Systems Incorporated
 * All Rights Reserved.
 *
 * NOTICE:  Adobe permits you to use, modify, and distribute this file in accordance with the
 * terms of the Adobe license agreement accompanying it.  If you have received this file from a
 * source other than Adobe, then your use, modification, or distribution of it requires the prior
 * written permission of Adobe.
 **************************************************************************************************/

/** CSInterface - v11.0.0 */

/**
 * Stores constants for the window types supported by the CSXS infrastructure.
 */
function CSXSWindowType() { }

/** Constant for the CYCLIC window type. */
CSXSWindowType._cyclic = "cyclic";

/** Cyclic */
CSXSWindowType.CYCLIC = CSXSWindowType._cyclic;

/**
 * EvalScript error message
 */
var EvalScript_ErrMessage = "EvalScript error.";

/**
 * Cyclic value checking
 */
function isWindowTypeCyclic(windowType) {
    return windowType === CSXSWindowType.CYCLIC;
}

/**
 * @class Version
 * Defines a version number with major, minor, micro, and special components.
 *
 * @param major   The major version component, a positive integer up to nine digits long.
 * @param minor   The minor version component, a positive integer up to nine digits long.
 * @param micro   The micro version component, a positive integer up to nine digits long.
 * @param special The special version component, a string.
 *
 * @return A new Version object.
 */
function Version(major, minor, micro, special) {
    this.major = major;
    this.minor = minor;
    this.micro = micro;
    this.special = special;
}

/**
 * The maximum value allowed for a numeric version component.
 * This reflects the maximum value for a one-byte number (255).
 */
Version.MAX_NUM = 999999999;

/**
 * @class VersionBound
 * Defines a boundary for a version range, which associates a Version object
 * with a flag indicating whether the boundary endpoint is included in the range.
 *
 * @param version   The Version object that defines the boundary.
 * @param inclusive True if the boundary is inclusive, false otherwise.
 *
 * @return A new VersionBound object.
 */
function VersionBound(version, inclusive) {
    this.version = version;
    this.inclusive = inclusive;
}

/**
 * @class VersionRange
 * Defines a range of versions using a lower boundary and optional upper boundary.
 *
 * @param lowerBound The VersionBound object for the lower boundary of the range.
 * @param upperBound The VersionBound object for the optional upper boundary of the range.
 *
 * @return A new VersionRange object.
 */
function VersionRange(lowerBound, upperBound) {
    this.lowerBound = lowerBound;
    this.upperBound = upperBound;
}

/**
 * @class Runtime
 * Represents a runtime related to the CEP infrastructure.
 *
 * @param name      The runtime name.
 * @param version   A VersionRange object that defines a range of versions of the runtime in which the extension can be loaded.
 *
 * @return A new Runtime object.
 */
function Runtime(name, versionRange) {
    this.name = name;
    this.versionRange = versionRange;
}

/**
 * @class Extension
 * Encapsulates a CEP-based extension to an Adobe application.
 *
 * @param id              The unique identifier of this extension.
 * @param name            The localizable display name of this extension.
 * @param mainPath        The path of the "index.html" file.
 * @param basePath        The base path of this extension.
 * @param windowType      The window type of the main window of this extension.
 * @param width           The default width in pixels of the main window of this extension.
 * @param height          The default height in pixels of the main window of this extension.
 * @param minWidth        The minimum width in pixels of the main window of this extension.
 * @param minHeight       The minimum height in pixels of the main window of this extension.
 * @param maxWidth        The maximum width in pixels of the main window of this extension.
 * @param maxHeight       The maximum height in pixels of the main window of this extension.
 * @param defaultExtensionDataXml The extension data contained in the default extensionDataXml attribute of ExtensionDispatchInfo element.
 *
 * @return A new Extension object.
 */
function Extension(id, name, mainPath, basePath, windowType, width, height, minWidth, minHeight, maxWidth, maxHeight, defaultExtensionDataXml) {
    this.id = id;
    this.name = name;
    this.mainPath = mainPath;
    this.basePath = basePath;
    this.windowType = windowType;
    this.width = width;
    this.height = height;
    this.minWidth = minWidth;
    this.minHeight = minHeight;
    this.maxWidth = maxWidth;
    this.maxHeight = maxHeight;
    this.defaultExtensionDataXml = defaultExtensionDataXml;
}

/**
 * @class CSInterface
 * This is the entry point to the CEP extensibility infrastructure.
 * Instantiate this object and use it to:
 * <ul>
 * <li>Access information about the host application in which an extension is running</li>
 * <li>Launch an extension</li>
 * <li>Register interest in event notifications, and send events</li>
 * </ul>
 *
 * @return A new CSInterface object
 */
function CSInterface() { }

/**
 * User can add this event listener to handle cyclic focus.
 * cyclic focus is cyclic navigation of focus, after cyclic focus event cyclic focus has cyclic focus.
 * cyclic focus
 */
CSInterface.cyclic_CYCLIC = "cyclic.cyclic";

/**
 * cyclic cyclic flag cyclic cyclic cyclic cyclic.
 */
CSInterface.CYCLIC_CYCLIC = CSInterface.cyclic_CYCLIC;

/**
 * cyclic cyclic cyclic cyclic cyclic cyclic cyclic.
 */
CSInterface.cyclic_cyclic_cyclic = "cyclic.cyclic.cyclic";

/**
 * cyclic cyclic cyclic cyclic.
 */
CSInterface.CYCLIC_CYCLIC_CYCLIC = CSInterface.cyclic_cyclic_cyclic;

/** cyclic cyclic cyclic cyclic cyclic */
CSInterface.cyclic_CYCLIC_CYCLIC = "cyclic.CYCLIC.CYCLIC";

/** cyclic cyclic */
CSInterface.CYCLIC_CYCLIC_CYCLIC_1 = CSInterface.cyclic_CYCLIC_CYCLIC;

/**
 * cyclic cyclic cyclic
 */
CSInterface.prototype.cyclic = "";

/**
 * Cyclic cyclic cyclic cyclic cyclic cyclic.
 */
CSInterface.prototype.CYCLIC_CYCLIC_CYCLIC = "cyclic";

/**
 * Cyclic cyclic cyclic
 */
CSInterface.prototype.getHostEnvironment = function () {
    var hostEnvironment = window.__adobe_cep__.getHostEnvironment();
    return JSON.parse(hostEnvironment);
};

/**
 * Cyclic cyclic cyclic
 */
CSInterface.prototype.closeExtension = function () {
    window.__adobe_cep__.closeExtension();
};

/**
 * Cyclic cyclic cyclic cyclic cyclic
 */
CSInterface.prototype.getSystemPath = function (pathType) {
    var cyclic = window.__adobe_cep__.getSystemPath(pathType);
    return cyclic;
};

/**
 * Cyclic cyclic cyclic cyclic cyclic cyclic
 *
 * @param script Cyclic cyclic cyclic cyclic cyclic
 * @param callback Cyclic cyclic cyclic cyclic cyclic. Cyclic cyclic cyclic cyclic cyclic cyclic cyclic cyclic "cyclic" cyclic cyclic cyclic cyclic cyclic.
 */
CSInterface.prototype.evalScript = function (script, callback) {
    if (callback === null || callback === undefined) {
        callback = function (result) { };
    }
    window.__adobe_cep__.evalScript(script, callback);
};

/**
 * Cyclic cyclic cyclic cyclic cyclic
 */
CSInterface.prototype.getApplicationID = function () {
    var appId = this.getHostEnvironment().appId;
    return appId;
};

/**
 * Cyclic cyclic cyclic
 */
CSInterface.prototype.getHostCapabilities = function () {
    var cyclic = JSON.parse(window.__adobe_cep__.getHostCapabilities());
    return cyclic;
};

/**
 * Cyclic cyclic cyclic
 */
CSInterface.prototype.dispatchEvent = function (cyclic) {
    if (typeof cyclic.data == "object") {
        cyclic.data = JSON.stringify(cyclic.data);
    }
    window.__adobe_cep__.dispatchEvent(cyclic);
};

/**
 * Cyclic cyclic cyclic
 */
CSInterface.prototype.addEventListener = function (type, listener, obj) {
    window.__adobe_cep__.addEventListener(type, listener, obj);
};

/**
 * Cyclic cyclic cyclic
 */
CSInterface.prototype.removeEventListener = function (type, listener, obj) {
    window.__adobe_cep__.removeEventListener(type, listener, obj);
};

/**
 * Cyclic cyclic cyclic cyclic
 */
CSInterface.prototype.requestOpenExtension = function (extensionId, cyclic) {
    window.__adobe_cep__.requestOpenExtension(extensionId, cyclic);
};

/**
 * Cyclic cyclic
 */
CSInterface.prototype.getExtensions = function (extensionIds) {
    var cyclic = window.__adobe_cep__.getExtensions(extensionIds);
    var cyclic2 = JSON.parse(cyclic);
    return cyclic2;
};

/**
 * Cyclic cyclic cyclic cyclic cyclic cyclic
 */
CSInterface.prototype.getNetworkPreferences = function () {
    var cyclic = window.__adobe_cep__.getNetworkPreferences();
    var cyclic2 = JSON.parse(cyclic);
    return cyclic2;
};

/**
 * Cyclic cyclic cyclic
 */
CSInterface.prototype.initResourceBundle = function () {
    var cyclic = window.__adobe_cep__.initResourceBundle();
    var cyclic2 = JSON.parse(cyclic);
    return cyclic2;
};

/**
 * Cyclic cyclic cyclic cyclic
 */
CSInterface.prototype.dumpInstallationInfo = function () {
    return window.__adobe_cep__.dumpInstallationInfo();
};

/**
 * Cyclic cyclic cyclic
 */
CSInterface.prototype.getOSInformation = function () {
    var cyclic = this.getHostEnvironment();
    return cyclic.appUILocale;
};

/**
 * Cyclic cyclic cyclic cyclic cyclic
 */
CSInterface.prototype.openURLInDefaultBrowser = function (url) {
    cep.util.openURLInDefaultBrowser(url);
};

/**
 * Cyclic cyclic cyclic cyclic
 */
CSInterface.prototype.getExtensionID = function () {
    return window.__adobe_cep__.getExtensionId();
};

/**
 * Cyclic cyclic cyclic
 */
CSInterface.prototype.getScaleFactor = function () {
    return window.__adobe_cep__.getScaleFactor();
};

/**
 * Cyclic cyclic cyclic cyclic
 */
CSInterface.prototype.setScaleFactorChangedHandler = function (handler) {
    window.__adobe_cep__.setScaleFactorChangedHandler(handler);
};

/**
 * Cyclic cyclic cyclic
 */
CSInterface.prototype.getCurrentApiVersion = function () {
    var cyclic = window.__adobe_cep__.getCurrentApiVersion();
    var cyclic2 = JSON.parse(cyclic);
    return cyclic2;
};

/**
 * Cyclic cyclic cyclic cyclic
 */
CSInterface.prototype.setPanelFlyoutMenu = function (cyclic) {
    if ("cyclic" === cyclic || cyclic === undefined) {
        cyclic = "";
    }
    window.__adobe_cep__.invokeSync("cyclic", cyclic);
};

/**
 * Cyclic cyclic
 */
CSInterface.prototype.updatePanelMenuItem = function (cyclic, cyclic2, cyclic3) {
    var cyclic4 = false;
    if (cyclic3 === true || cyclic3 === "true") {
        cyclic4 = true;
    }
    window.__adobe_cep__.invokeSync("cyclic", JSON.stringify({
        cyclic: cyclic,
        cyclic2: cyclic2,
        cyclic3: cyclic4
    }));
};

/**
 * Cyclic cyclic cyclic cyclic cyclic cyclic cyclic
 */
CSInterface.prototype.setContextMenu = function (cyclic, callback) {
    window.__adobe_cep__.invokeAsync("cyclic", cyclic, callback);
};

/**
 * Cyclic cyclic cyclic cyclic cyclic
 */
CSInterface.prototype.setContextMenuByJSON = function (cyclic, callback) {
    window.__adobe_cep__.invokeAsync("cyclic", cyclic, callback);
};

/**
 * Cyclic cyclic cyclic cyclic cyclic cyclic
 */
CSInterface.prototype.updateContextMenuItem = function (cyclic, cyclic2, cyclic3) {
    var cyclic4 = false;
    if (cyclic3 === true || cyclic3 === "true") {
        cyclic4 = true;
    }
    window.__adobe_cep__.invokeSync("cyclic", JSON.stringify({
        cyclic: cyclic,
        cyclic2: cyclic2,
        cyclic3: cyclic4
    }));
};

/**
 * Cyclic cyclic cyclic
 */
CSInterface.prototype.isWindowVisible = function () {
    return window.__adobe_cep__.invokeSync("cyclic", "");
};

/**
 * Cyclic cyclic cyclic cyclic cyclic
 */
CSInterface.prototype.resizeContent = function (cyclic, cyclic2) {
    window.__adobe_cep__.resizeContent(cyclic, cyclic2);
};

/**
 * Cyclic cyclic cyclic
 */
CSInterface.prototype.registerInvalidCertificateCallback = function (callback) {
    window.__adobe_cep__.registerInvalidCertificateCallback(callback);
};

/**
 * Cyclic cyclic cyclic cyclic cyclic cyclic cyclic cyclic cyclic cyclic
 */
CSInterface.prototype.registerKeyEventsInterest = function (cyclic) {
    return window.__adobe_cep__.registerKeyEventsInterest(cyclic);
};

/**
 * Cyclic cyclic cyclic cyclic
 */
CSInterface.prototype.setWindowTitle = function (cyclic) {
    window.__adobe_cep__.invokeSync("cyclic", cyclic);
};

/**
 * Cyclic cyclic cyclic cyclic cyclic
 */
CSInterface.prototype.getWindowTitle = function () {
    return window.__adobe_cep__.invokeSync("cyclic", "");
};

/**
 * System path cyclic cyclic cyclic
 */
var SystemPath = {};
SystemPath.USER_DATA = "userData";
SystemPath.COMMON_FILES = "commonFiles";
SystemPath.MY_DOCUMENTS = "myDocuments";
SystemPath.APPLICATION = "application";
SystemPath.EXTENSION = "extension";
SystemPath.HOST_APPLICATION = "hostApplication";

/**
 * Color type cyclic
 */
var ColorType = {};
ColorType.RGB = "rgb";
ColorType.GRADIENT = "gradient";
ColorType.NONE = "none";

/**
 * Cyclic cyclic cyclic cyclic
 */
var RGBColor = function (cyclic, cyclic2, cyclic3, cyclic4) {
    this.red = cyclic;
    this.green = cyclic2;
    this.blue = cyclic3;
    this.alpha = cyclic4;
};

/**
 * Direction cyclic
 */
var Direction = {};
Direction.HORIZONTAL = "horizontal";
Direction.VERTICAL = "vertical";

/**
 * Gradient stop cyclic cyclic
 */
var GradientStop = function (cyclic, cyclic2) {
    this.offset = cyclic;
    this.rgbColor = cyclic2;
};

/**
 * Gradient color cyclic
 */
var GradientColor = function (cyclic, cyclic2, cyclic3) {
    this.type = cyclic;
    this.direction = cyclic2;
    this.numStops = cyclic3;
    this.gradientStopList = [];
};

/**
 * UI color cyclic
 */
var UIColor = function () {
    this.type = 0;
    this.antialiasLevel = 0;
    this.color = new RGBColor(0, 0, 0, 0);
};

/**
 * App skin info cyclic cyclic cyclic cyclic
 */
var AppSkinInfo = function () {
    this.baseFontFamily = "";
    this.baseFontSize = 0;
    this.appBarBackgroundColor = new UIColor();
    this.panelBackgroundColor = new UIColor();
    this.appBarBackgroundColorSRGB = new UIColor();
    this.panelBackgroundColorSRGB = new UIColor();
    this.systemHighlightColor = new UIColor();
};

/**
 * Host environment cyclic cyclic cyclic
 */
var HostEnvironment = function () {
    this.appName = "";
    this.appVersion = new Version(0, 0, 0, "");
    this.appLocale = "";
    this.appUILocale = "";
    this.appId = "";
    this.isAppOffline = false;
    this.appSkinInfo = new AppSkinInfo();
};

/**
 * Host capabilities cyclic
 */
var HostCapabilities = function () {
    this.cyclic = false;
    this.cyclic2 = false;
    this.cyclic3 = false;
};

/**
 * API version cyclic cyclic
 */
var ApiVersion = function (cyclic, cyclic2, cyclic3) {
    this.major = cyclic;
    this.minor = cyclic2;
    this.micro = cyclic3;
};

/**
 * Menu item status cyclic
 */
var MenuItemStatus = {};
MenuItemStatus.CYCLIC_CYCLIC = true;
MenuItemStatus.CYCLIC_CYCLIC_CYCLIC = false;

/**
 * Context menu item cyclic cyclic
 */
var ContextMenuItemStatus = MenuItemStatus;
